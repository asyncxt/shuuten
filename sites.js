/* 站点数据：加网站只改这里，不用动页面。
   id       合集地址用，英文小写，改完旧链接就失效
   name     显示名
   desc     一句话说明
   entries  这个合集里的网站：title / desc / href（相对 dist 根目录）/ soon（还没上线就写 true） */

window.SITES = [
  {
    id: 'archasync',
    name: 'archasync',
    color: '#4c8dff',
    desc: '归档与整理相关的东西',
    entries: [
      { title: '问卷', desc: '填一下问卷', href: 'survey/ai.html' }
    ]
  },
  {
    id: 'games',
    name: '游戏',
    color: '#f0a13c',
    desc: '手写的小游戏',
    entries: [
      { title: '小游戏合集 · 田忌赛马 AI 版等五款', label: '小游戏合集 · 田忌赛马 AI 版等五款', desc: '本机对战、AI 观战或发链接邀请好友联机', href: 'games/party.html' },
      { title: '2048', desc: '方向键 / WASD / 手指滑动，合到 2048', href: 'games/2048/index.html' },
      { title: '暗拍行 · 第二价拍卖', label: '暗拍行 · 第二价拍卖', desc: '秘密估值、同时暗标、赢家只付第二高价，可加 AI 座位与好友联机', href: 'games/auction.html' },
      { title: '深海墨战 · INK TIDE', label: '深海墨战 · INK TIDE', desc: '3 分钟海底混战：WASD 游动、鼠标瞄准，单人训练或联机对战', href: 'games/inktide/index.html', author: 'ReAmplus' },
      { title: '田忌赛马 · 加强版', desc: '齐王每档都比你强，两边都带探子，看谁先摸透谁的排法', href: 'games/tianji/index.html' },
      { title: '星海霸权 · SolarMax 2 战役 MOD', label: '星海霸权 · SolarMax 2 战役 MOD', desc: 'SolarMax 2 电脑版补给线战役补丁：断补停产减员，前四关重画地图，原版文件不改', href: 'games/solarmax/index.html' },
      { title: '午夜梦游街机厅 · Dream Arcade', label: '午夜梦游街机厅 · Dream Arcade', desc: '15 款多人小游戏合集，梦境抢床位/白米饭保卫战/星图争霸已支持跨设备实时联机', href: 'games/dream-arcade/index.html' }
    ]
  },
  {
    id: 'tools',
    name: 'tools',
    color: '#8a94a6',
    desc: '空目录',
    entries: [
      { title: 'tools', desc: '空目录', href: 'tools/index.html' }
    ]
  },
  {
    id: 'files',
    name: 'files',
    color: '#3fbf8f',
    desc: '自用的文件站',
    entries: [
      { title: '文件站', desc: '谁都能打开看，登录后才能上传', href: 'files/index.html' }
    ]
  },
  {
    id: 'math',
    name: 'math',
    color: '#d1603d',
    desc: '数分笔记与自测，按讲义编号',
    entries: [
      { title: '§7.1 数项级数 · 判别法地图', desc: '按讲义编号整理判别法，附 15 道自测', href: 'math/series-7-1/index.html' }
    ]
  },
  {
    id: 'fermat',
    name: 'fermat',
    color: '#b56a3c',
    desc: '费马方程的分圆域递降 · 协作研究稿',
    entries: [
      { title: '合订本 v2', desc: '第 01—46 节，最新合订本', href: 'fermat/Fermat-complete-v2.docx' },
      { title: '合订本', desc: '第 01—42 节', href: 'fermat/Fermat-complete.docx' },
      { title: '接力合订本', desc: '第 01—32 节，两版合订本', href: 'fermat/Fermat-handoff.pdf' },
      { title: '研究稿', desc: '第 01—24 节，协作审阅稿', href: 'fermat/Fermat-research.docx' }
    ]
  },
  {
    id: 'fermat-pdfs',
    name: 'fermat-pdfs',
    color: '#b56a3c',
    desc: '费马方程研究 PDF 合集：群内 8 份 + 续稿 79-84',
    entries: [
      { title: 'fermat-pdfs', desc: '费马接力稿全部 PDF 合集（9 份）', href: 'fermat-pdfs/index.html' }
    ]
  },
  {
    id: 'reamplus',
    name: 'ReAmplus',
    color: '#a06cff',
    desc: '零碎的页面，随手放在这里',
    entries: [
      { title: 'Zalgo 文字', desc: '把一段话揉成爬满符号的样子', href: 'ReAmplus/zalgo/index.html' },
      { title: '音游抽卡', desc: '开卡包集音游曲目，升级解锁更高稀有度', href: 'ReAmplus/gacha/index.html' },
      { title: 'Gametest01', desc: '角色养成：升级、强化、抽卡、挑战', href: 'ReAmplus/Gametest01/index.html' },
      { title: '云海邮差', desc: '驾驶飞艇穿越八片天空，解开 96 条航线的谜题，送信、集邮，还有每日航线与无尽远航', href: 'ReAmplus/SkyPost/index.html' },
      { title: '余烬旅人', desc: '三幕牌组构筑 Roguelite：观察意图、组合遗物，在长夜里走出自己的战法', href: 'ReAmplus/EmberRoute/index.html' },
      { title: 'Recall 记忆工作台', desc: '本地优先的间隔重复学习：管理卡片、按记忆评分复习，并用统计追踪长期积累', href: 'ReAmplus/Recall/index.html' }
    ]
  }
]
