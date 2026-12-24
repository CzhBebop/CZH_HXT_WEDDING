// The Chinese films use excerpts. English and Japanese lines are translated for this page.
// References stay here so opening a letter never contacts a third party.
(() => {
  'use strict'
  const letters = [
    ["蓝色大门","虽然我闭着眼睛，\n也看不见自己，\n但是我却可以看见你。"], // 节选自原版瓶中信
    ["不能说的秘密","我能遇见你\n已经是很不可思议了。"], // https://www.1905.com/mdb/film/58227/
    ["重庆森林","如果记忆也是一个罐头的话，\n我希望这罐罐头不会过期。"], // https://www.bilibili.com/video/av23521908/
    ["那些年，我们一起追的女孩","我也很喜欢，\n当年喜欢着你的我。\n那时候的我，\n简直无时无刻都在发光呢。"], // https://cava.tw/entertainment/moviestv/237281
    ["花样年华","如果我多一张船票，\n你会不会跟我一起走？"], // https://m.1905.com/m/news/vivo/1584385.shtml?isNews=1&showComments=0
    ["我的少女时代","搭住她肩的那一刻，\n我第一次发现，\n心，可以跳得那么快。"], // https://ent.yxlady.com/201604/1124733.shtml
    ["少年的你","你保护世界，我保护你。"], // https://news.sina.cn/2019-10-29/detail-iicezzrr5767956.d.html
    ["听说","爱情跟梦想\n都是很奇妙的事情，\n不用听，不用说，\n也不用被翻译，就能感受到它。"], // https://inmywordz.com/archives/1750
    ["大话西游之大圣娶亲","我的意中人是一个盖世英雄，\n有一天他会穿着金甲圣衣，\n脚踏七色彩云前来娶我。"], // https://zh.wikiquote.org/zh-hant/%E5%A4%A7%E8%A9%B1%E8%A5%BF%E9%81%8A
    ["北京遇上西雅图","他可以每天早晨\n都为我跑几条街，\n去买我最爱吃的豆浆、油条。"], // https://www.1905.com/mdb/film/2208782/
    ["海角七号","留下来，或者我跟你走。"], // https://www.zgwypl.com/content/details48_39429.html
    ["怦然心动","偶尔，你会遇见一个\n彩虹般绚烂的人。\n一旦遇见，\n就再也没人能比得上。"], // https://www.imdb.com/title/tt0817177/quotes/?item=qt1453981
    ["白日梦想家","美好的事物，\n从来不会嚷着让人看见。"], // https://www.imdb.com/title/tt0359950/quotes/?item=qt2080499
    ["时空恋旅人","生命里的每一天，\n我们都在一起穿越时光。"], // https://www.imdb.com/title/tt2194499/quotes/?item=qt5332943
    ["当哈利遇到莎莉","每次你觉得我傻，\n鼻梁上就会皱起一道小纹。\n我喜欢极了。"], // https://www.imdb.com/title/tt0098635/quotes/?item=qt3700537
    ["电子情书","要是知道你的名字和地址，\n我就寄一束刚削好的铅笔给你。"], // https://en.wikiquote.org/wiki/You%27ve_Got_Mail
    ["大鱼","听说，遇见一生所爱的时候，\n时间会停下来。\n原来是真的。"], // https://www.imdb.com/title/tt0319061/quotes/
    ["西雅图夜未眠","那感觉就像回到家，\n回到一个我从没去过的家。"], // https://www.imdb.com/title/tt0108160/quotes/?item=qt0293328
    ["傲慢与偏见","从今天起，\n我再也不愿与你分离。"], // https://www.imdb.com/title/tt0414387/quotes/
    ["恋恋笔记本","如果你是一只鸟，\n那我也是一只鸟。"], // https://www.imdb.com/title/tt0332280/quotes/?item=qt0417849
    ["楚门的世界","早上好！\n要是今天没再见着你，\n就先祝你下午好、晚上好，\n还有晚安！"], // https://www.imdb.com/title/tt0120382/?lang=en
    ["真爱至上","我有个预感，\n只要你用心找找，\n就会发现爱其实无处不在。"], // https://www.imdb.com/title/tt0314331/quotes/?item=qt0456485
    ["午夜巴黎","我觉得，巴黎最美的时候，\n是下雨的时候。"], // https://www.imdb.com/title/tt1605783/characters/nm2244205/
    ["侧耳倾听","好想快点见到你，\n我就在心里一遍遍喊你的名字。\n结果呀，你真的探出头来了。"], // https://castel.jp/p/8063
    ["你的名字。","不管你在世界的哪个角落，\n我都一定会再去见你。"], // https://eiga-square.jp/title/kimi_no_na_ha/quotes/16
    ["天气之子","你看，天马上就要放晴了。"], // https://www.b-ch.com/titles/6948/?ttl_c=6948
    ["天空之城","你从天上飘下来的时候，\n我的心怦怦直跳。\n我想，一定有什么\n美好的事开始了。"], // https://eiga-square.jp/title/tenku_no_shiro_laputa/quotes/3
    ["铃芽之旅","清晨来了，夜晚又来。\n就这样一天一天，\n你会在光里长大。"], // https://www.shachikudayo.com/entry/2022/11/11/185612
    ["秒速5厘米","明年要是也能\n一起看樱花就好了。"], // https://www.youtube.com/watch?v=Nv-BHb2hjx4
    ["花束般的恋爱","走路要花三十分钟的\n那段回家路，\n变得比什么都珍贵。"], // https://mainichikirei.jp/article/20210126dog00m100013000c.html
    ["魔女宅急便","虽然偶尔也会垂头丧气，\n可我呀，很喜欢这座小城。"], // https://eiga-square.jp/title/majo_no_takyubin/quotes/22
    ["悬崖上的金鱼姬","小鱼波妞、半人鱼波妞、\n变成人的波妞，我全都喜欢。"], // https://eiga-square.jp/title/gake_no_ue_no_ponyo/quotes/16
    ["岁月的童话","下雨天……还有阴天和晴天，\n你最喜欢哪一种？"], // https://eiga-square.jp/title/omoide_poroporo/quotes/4
    ["言叶之庭","长这么大，\n也许这一刻是最幸福的。"], // https://ska-me-crazy2750.hatenablog.com/entry/2018/03/03/125426
    ["千与千寻","发生过的事是不会忘的，\n只是一时想不起来罢了。"], // https://eiga-square.jp/title/sen_to_chihiro_no_kamikakushi/quotes/17
    ["穿越时空的少女","嗯，我马上就去。\n跑着去见你。"], // https://eiga-square.jp/title/toki_wo_kakeru_syoujo/quotes/21
  ]
  const dialog = document.getElementById('letter')
  const another = document.getElementById('another-letter')
  const key = 'ch.bottles.v1'
  let remaining = [], previous = -1
  const valid = i => Number.isInteger(i) && i >= 0 && i < letters.length
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (saved && valid(saved.previous) && Array.isArray(saved.remaining)
        && saved.remaining.every(valid) && !saved.remaining.includes(saved.previous)
        && new Set(saved.remaining).size === saved.remaining.length) {
      ;({remaining, previous} = saved)
    }
  } catch { /* Private browsing may disallow storage. */ }

  function draw() {
    if (!remaining.length) {
      remaining = letters.map((_, i) => i)
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[remaining[i], remaining[j]] = [remaining[j], remaining[i]]
      }
      const end = remaining.length - 1
      if (remaining[end] === previous) {
        ;[remaining[end], remaining[0]] = [remaining[0], remaining[end]]
      }
    }
    previous = remaining.pop()
    try { sessionStorage.setItem(key, JSON.stringify({remaining, previous})) } catch {}
    const [film, line] = letters[previous]
    document.getElementById('letter-quote').textContent = '“' + line + '”'
    document.getElementById('letter-film').textContent = '——《' + film + '》'
    dialog.scrollTop = 0
    if (dialog.open && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.querySelector('figure').animate?.([
        {opacity: .1, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}
      ], {duration: 400, easing: 'ease-out'})
    }
  }
  // Draw before the site's existing click handler opens the native dialog.
  document.querySelectorAll('[data-letter]').forEach(button => button.addEventListener('click', draw, true))
  another.hidden = false
  another.addEventListener('click', draw)

  // The existing form resets only on a confirmed write. A failed submission retains the draft.
  const form = document.getElementById('post')
  let ended
  form.addEventListener('reset', () => {
    clearTimeout(ended)
    form.classList.add('bottle-sent')
    ended = setTimeout(() => form.classList.remove('bottle-sent'), 3000)
  })
  form.addEventListener('input', () => form.classList.remove('bottle-sent'))
})()
