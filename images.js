/* Load as a classic script. Also serves as the single-use HEIC decoding worker.
   See vendor/NOTICE.txt for the local codec, licenses and CSP requirements. */
(() => {
  'use strict';

  const KiB = 1024;
  // The bucket limits an object to decimal MB, independent of base64 overhead.
  const maxPhotoBytes = 10_000_000;
  const maxEdge = 8192;
  // Keep normal 4032×3024 phone pictures intact without hitting WebKit's
  // canvas area ceiling or keeping multiple 48 MP buffers on a phone.
  const ua = navigator.userAgent;
  const compact = /Android|Mobile|iPhone|iPad|iPod/.test(ua) ||
    (/AppleWebKit/.test(ua) && !/Chrome|Chromium/.test(ua)) || navigator.deviceMemory <= 4;
  const maxPixels = compact ? 16e6 : 52e6;
  const badFile = '无法读取这张照片，请换一张，或先存为 JPG 或 PNG。';
  const badHeic = '暂时无法打开这张 HEIC 照片，请在相册中转为 JPG 后重试。';
  const tooLarge = '这张照片的分辨率太高，请缩小后再试。';
  const failed = '照片处理失败，请换一张较小的照片重试。';

  function dimensions(width, height, edge) {
    const scale = Math.min(1, edge / Math.max(width, height), Math.sqrt(maxPixels / (width * height)));
    return [Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))];
  }

  // Keep the optional decoder's memory and CPU work out of the guest page.
  // A worker is terminated after each request, including errors and timeouts.
  if (typeof document === 'undefined') {
    self.onunhandledrejection = () => self.postMessage({error: badHeic});
    self.onmessage = async ({data: {file, edge}}) => {
      try {
        importScripts('./vendor/libheif-1.23.7.js');
        const engine = self.libheif();
        const frames = new engine.HeifDecoder().decode(new Uint8Array(await file.arrayBuffer()));
        const image = frames.find(frame => frame.is_primary()) || frames[0];
        const width = image.get_width();
        const height = image.get_height();
        // Bound RGBA allocation before decoding the primary frame.
        if (width <= 0 || height <= 0 || width * height > 52e6) {
          return self.postMessage({error: tooLarge});
        }
        const pixels = await new Promise(resolve => image.display(new ImageData(width, height), resolve));
        if (!pixels) throw new Error();
        const [resizeWidth, resizeHeight] = dimensions(width, height, edge);
        if (self.createImageBitmap) {
          const bitmap = await createImageBitmap(pixels, {resizeWidth, resizeHeight, resizeQuality: 'high'});
          self.postMessage({bitmap}, [bitmap]);
        } else {
          self.postMessage({pixels}, [pixels.data.buffer]);
        }
      } catch {
        self.postMessage({error: badHeic});
      }
    };
    return;
  }

  const workerURL = document.currentScript && document.currentScript.src;

  function read(blob, method) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reader.onabort = () => reject(new Error(badFile));
      reader[method](blob);
    });
  }

  // Check actual raster signatures before handing any content to <img>. Some
  // mobile pickers supply empty MIME types or return JPEG bytes for .heic.
  async function rasterType(file) {
    if (!(file instanceof Blob) || !file.size) throw new Error(badFile);
    if (file.size > 20 * 1024 * KiB) throw new Error('每张照片不能超过 20 MB，请缩小后再试。');
    if (/svg|html/i.test(file.type) || /\.(svgz?|x?html?)$/i.test(file.name)) throw new Error(badFile);
    const bytes = new Uint8Array(await read(file.slice(0, 64), 'readAsArrayBuffer'));
    const header = String.fromCharCode(...bytes);
    if (header.startsWith('\xff\xd8\xff')) return 'image/jpeg';
    if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
    if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'image/webp';
    if (/^GIF8[79]a/.test(header)) return 'image/gif';
    if (header.startsWith('BM')) return 'image/bmp';
    if (/^(II\x2a\x00|MM\x00\x2a)/.test(header)) return 'image/tiff';
    if (/^(\xff\x0a|\x00\x00\x00\x0cJXL )/.test(header)) return 'image/jxl';
    if (header.slice(4, 8) === 'ftyp') {
      const brands = header.slice(8);
      if (/avif|avis/.test(brands)) return 'image/avif';
      if (/hei[csx]|hev[cx]|heim|heis|hevm|hevs/.test(brands)) return 'image/heic';
      if (/mif1|msf1/.test(brands)) return 'image/heif';
    }
    throw new Error(badFile);
  }

  function canvas(width, height) {
    const result = document.createElement('canvas');
    result.width = width;
    result.height = height;
    return result;
  }

  function decodeHeic(file, edge) {
    if (!workerURL || !window.Worker) throw new Error(badHeic);
    return new Promise((resolve, reject) => {
      let worker;
      let timer;
      const finish = (error, image) => {
        clearTimeout(timer);
        if (worker) worker.terminate();
        if (error) reject(new Error(error));
        else resolve(image);
      };
      try {
        worker = new Worker(workerURL);
        timer = setTimeout(() => finish(badHeic), 90000);
        worker.onerror = worker.onmessageerror = () => finish(badHeic);
        worker.onmessage = ({data}) => {
          if (data.error || data.bitmap) return finish(data.error, data.bitmap);
          try {
            const pixels = data.pixels;
            const source = canvas(pixels.width, pixels.height);
            source.getContext('2d').putImageData(pixels, 0, 0);
            finish(null, source);
          } catch {
            finish(badHeic);
          }
        };
        worker.postMessage({file, edge});
      } catch {
        finish(badHeic);
      }
    });
  }

  async function decode(file, edge) {
    const type = await rasterType(file);
    const url = URL.createObjectURL(file.slice(0, file.size, type));
    try {
      // Current mobile browsers respect EXIF orientation in <img> and drawImage.
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = url;
      });
      if (!image.naturalWidth || !image.naturalHeight) throw new Error();
      return image;
    } catch {
      if (type === 'image/heic' || type === 'image/heif') return decodeHeic(file, edge);
      throw new Error(badFile);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function resize(source, edge) {
    const [w, h] = dimensions(source.naturalWidth || source.width, source.naturalHeight || source.height, edge);
    const result = canvas(w, h);
    const context = result.getContext('2d', {alpha: false});
    // Flatten transparency and export only pixels, dropping EXIF/GPS and filenames.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, w, h);
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, w, h);
    return result;
  }

  function sign(sheet, name) {
    const author = Array.from(String(name || '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim()).slice(0, 24).join('');
    const label = author ? '岛上见闻 · ' + author : '岛上见闻';
    const {width, height} = sheet;
    const ctx = sheet.getContext('2d');
    const size = Math.min(height / 12, Math.max(width, height) * 0.022);
    const margin = Math.min(width * 0.035, size * 1.2);
    ctx.font = '500 ' + size + 'px "Songti SC", "Noto Serif CJK SC", "PingFang SC", serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(12,34,39,.78)';
    ctx.shadowBlur = size * 0.21;
    ctx.shadowOffsetY = size * 0.05;
    ctx.fillStyle = 'rgba(255,253,245,.90)';
    ctx.fillText(label, width - margin, height - margin, width * 0.58);
  }

  async function encode(sheet, quality) {
    const blob = await new Promise(resolve => sheet.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || !blob.size || blob.type !== 'image/jpeg') throw new Error(failed);
    return blob;
  }

  async function base64(blob) {
    return (await read(blob, 'readAsDataURL')).split(',')[1];
  }

  // Try full detail first. Only lower quality when the actual file is over
  // budget, and only reduce dimensions if even q=.85 is too large. Every
  // attempt starts from the rendered pixels, never a previously encoded JPEG.
  async function highResolution(sheet) {
    let current = sheet;
    try {
      for (;;) {
        let blob = await encode(current, .97);
        if (blob.size <= maxPhotoBytes) return base64(blob);
        blob = await encode(current, .85);
        if (blob.size <= maxPhotoBytes) {
          let lo = 85, hi = 97;
          while (hi - lo > 1) {
            const mid = Math.floor((lo + hi) / 2);
            const candidate = await encode(current, mid / 100);
            if (candidate.size <= maxPhotoBytes) {
              lo = mid;
              blob = candidate;
            } else hi = mid;
          }
          return base64(blob);
        }
        const ratio = .98 * Math.sqrt(maxPhotoBytes / blob.size);
        const edge = Math.floor(Math.max(current.width, current.height) * ratio);
        if (edge < 48) throw new Error(failed);
        if (current !== sheet) current.width = 0;
        current = resize(sheet, edge);
      }
    } finally {
      if (current !== sheet) current.width = 0;
    }
  }

  async function jpeg(sheet, limit, quality) {
    let current = sheet;
    try {
      // Favor resolution, but keep enough quality even for highly detailed scenes.
      for (;;) {
        for (const q of [quality, quality - 0.08, quality - 0.17, quality - 0.26]) {
          const blob = await encode(current, q);
          if (blob.size <= limit) return base64(blob);
        }
        const edge = Math.floor(Math.max(current.width, current.height) * 0.8);
        if (edge < 48) throw new Error(failed);
        if (current !== sheet) current.width = 0;
        current = resize(sheet, edge);
      }
    } finally {
      if (current !== sheet) current.width = 0;
    }
  }

  window.prepareIslandPhoto = async function prepareIslandPhoto(file, mode, name = '') {
    if (mode !== 'board' && mode !== 'portrait') throw new Error('请选择照片用途。');
    const board = mode === 'board';
    const hd = window.islandHD === true;
    const edge = hd ? maxEdge : board ? 1280 : 2048;
    let source, display, thumbnail;
    try {
      source = await decode(file, edge);
      display = resize(source, edge);
      if (source.close) source.close();
      if (source instanceof HTMLCanvasElement) source.width = 0;
      source = null;
      if (board) sign(display, name);
      thumbnail = resize(display, 384);
      const thumb = await jpeg(thumbnail, 38 * KiB, 0.81);
      thumbnail.width = 0;
      const photo = hd ? await highResolution(display)
        : await jpeg(display, (board ? 400 : 680) * KiB, board ? 0.88 : 0.92);
      return {photo, thumb};
    } catch (error) {
      if (error && /[\u4e00-\u9fff]/.test(error.message)) throw error;
      throw new Error(failed);
    } finally {
      if (source && source.close) source.close();
      if (display) display.width = 0;
      if (thumbnail) thumbnail.width = 0;
    }
  };
})();
