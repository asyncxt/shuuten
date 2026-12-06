/* 音游抽卡 · 界面
   所有规则在 game.js，这里只负责画和接事件。 */
;(function () {
  'use strict'

  const D = window.GachaData
  const G = window.GachaGame
  const RARITY = {}
  D.rarities.forEach((r) => { RARITY[r.id] = r })
  const RARITY_TOTAL = {}
  for (const c of D.cards) RARITY_TOTAL[c.rarity] = (RARITY_TOTAL[c.rarity] || 0) + 1
  const TIER_DESC = ['UR', 'SSR', 'SR', 'R', 'N']

  let S = G.load()
  let tab = 'pull'
  let pending = null
  let resetArmed = 0
  let resetTimer = 0
  let searchTimer = 0
  const bookFilter = { status: 'all', rarity: 'all', game: 'all', tag: 'all', q: '' }

  const $ = (sel, el) => (el || document).querySelector(sel)
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel))

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]))
  }
  function fmt(n) { return Number(n || 0).toLocaleString('zh-CN') }

  /* ── 顶部 ─────────────────────────────────────────── */
  function renderHud() {
    const s = G.stats(S)
    $('#hudLevel').textContent = S.level
    $('#hudDust').textContent = fmt(S.dust)
    $('#hudCollect').textContent = s.uniq + '/' + s.totalCards
    const need = G.xpForNext(S)
    const pct = need ? Math.min(100, (S.xp / need) * 100) : 100
    $('#xpFill').style.width = pct + '%'
    $('#xpText').textContent = need
      ? 'Lv.' + S.level + ' · ' + S.xp + ' / ' + need + ' XP'
      : 'Lv.' + S.level + ' · 已满级'
  }

  /* ── 抽卡页 ───────────────────────────────────────── */
  function effectiveLine(pack) {
    const eo = G.packOdds(S.level, pack)
    const parts = []
    for (const r of TIER_DESC) {
      if (eo[r] >= 0.05) parts.push(r + ' ' + eo[r].toFixed(1) + '%')
      if (parts.length >= 3) break
    }
    return parts.length ? parts.join(' · ') : '—'
  }

  function packHtml(pack) {
    const locked = S.level < (pack.unlockLevel || 1)
    const owned = S.packs[pack.id] || 0
    let foot
    if (locked) foot = '<span class="lockline">Lv.' + pack.unlockLevel + ' 解锁</span>'
    else if (owned > 0) foot = '<span class="owned">拥有 ' + owned + '</span>'
    else if (pack.price > 0) foot = '<span class="price">' + fmt(pack.price) + ' 星屑</span>'
    else foot = '<span class="owned">免费</span>'

    return '<div class="pack' + (locked ? ' locked' : '') + '">' +
      '<div class="pack-head"><h3>' + esc(pack.name) + '</h3>' +
      '<span class="count">' + pack.count + ' 张</span></div>' +
      '<p class="desc">' + esc(pack.desc) + '</p>' +
      '<div class="oddsline">' + effectiveLine(pack) + '</div>' +
      '<div class="pack-foot">' + foot +
      '<button class="btn small ' + (locked ? 'ghost' : 'primary') + '" data-act="pull" data-pack="' + pack.id + '"' +
      (locked ? ' disabled' : '') + '>' +
      (locked ? '未解锁' : owned > 0 ? '打开' : pack.price > 0 ? '购买并抽取' : '免费开包') +
      '</button></div></div>'
  }

  function recentHtml() {
    if (!S.log.length) return '<div class="hint">还没有抽过卡，先开一个每日免费包。</div>'
    return S.log.slice(0, 8).map((e) => {
      const p = G.packById(e.packId)
      const chips = e.results.map((r) => {
        const rr = RARITY[r.rarity]
        const c = G.cardById(r.id)
        const name = c ? c.name : r.id
        const short = name.length > 15 ? name.slice(0, 14) + '…' : name
        return '<span class="mini" style="background:' + rr.color + '" title="' + esc(name) + '">' + esc(short) + '</span>'
      }).join('')
      return '<div class="row"><span class="packname">' + esc(p ? p.name : e.packId) + '</span>' + chips + '</div>'
    }).join('')
  }

  function renderPull() {
    const claimed = S.daily.date === G.todayKey()
    const pity = S.pulls.since
    const groups = ['常驻', '主题', '稀有度', '音游'].map((g) => {
      const list = D.packs.filter((p) => p.group === g && !p.daily)
      if (!list.length) return ''
      return '<h3 class="sec">' + g + '</h3><div class="pack-grid">' + list.map(packHtml).join('') + '</div>'
    }).join('')

    const odds = G.odds(S.level)
    const oddsRows = D.rarities.map((r) =>
      '<tr><td style="color:' + r.color + '">' + r.id + ' ' + r.name + '</td><td>' +
      odds[r.id].toFixed(1) + '%</td><td>' + (RARITY_TOTAL[r.id] || 0) + '</td></tr>').join('')

    $('#pane-pull').innerHTML =
      '<div class="daily">' +
      '<div class="grow"><div class="d-title">每日签到包</div>' +
      '<div class="d-sub">每天免费 3 张 · 连续签到 ' + S.daily.streak + ' 天 · 每次签到另送 25 星屑</div></div>' +
      '<button class="btn ' + (claimed ? 'ghost' : 'gold') + '" data-act="pull" data-pack="daily"' +
      (claimed ? ' disabled' : '') + '>' + (claimed ? '明天再来' : '免费开包') + '</button>' +
      '</div>' +
      '<div class="pity">' +
      '<span class="p-item">SR 保底 <b>' + pity.SR + '/' + G.PITY.SR + '</b></span>' +
      '<span class="p-item">SSR 保底 <b>' + pity.SSR + '/' + G.PITY.SSR + '</b></span>' +
      '<span class="p-item">UR 保底 <b>' + pity.UR + '/' + G.PITY.UR + '</b></span>' +
      '</div>' +
      groups +
      '<details class="odds"><summary>当前等级概率一览（Lv.' + S.level + '）</summary>' +
      '<div class="odds-body"><table class="odds-table">' +
      '<thead><tr><th>稀有度</th><th>概率</th><th>池内张数</th></tr></thead><tbody>' + oddsRows + '</tbody></table>' +
      '<div class="hint">主题卡包会把概率按池子重新折算；保底触发时会把低稀有度直接抬到保底线，不挤掉本来的高档。</div>' +
      '</div></details>' +
      '<h3 class="sec">最近抽卡</h3><div class="recent">' + recentHtml() + '</div>'
  }

  /* ── 图鉴 ─────────────────────────────────────────── */
  function selectOptions(list, current, allLabel) {
    return '<option value="all"' + (current === 'all' ? ' selected' : '') + '>' + allLabel + '</option>' +
      list.map((v) => '<option value="' + esc(v) + '"' + (current === v ? ' selected' : '') + '>' + esc(v) + '</option>').join('')
  }

  function allGames() {
    const set = {}
    for (const c of D.cards) for (const g of c.games) set[g] = true
    return Object.keys(set).sort((a, b) => a.localeCompare(b, 'zh-CN'))
  }

  function allTags() {
    const set = {}
    for (const c of D.cards) for (const t of c.tags || []) set[t] = true
    return Object.keys(set)
  }

  function renderBook() {
    const s = G.stats(S)
    const pct = s.totalCards ? (s.uniq / s.totalCards) * 100 : 0
    const rarityBars = D.rarities.map((r) => {
      const total = RARITY_TOTAL[r.id] || 0
      const own = s.byRarity[r.id] || 0
      return '<div class="rb" style="color:' + r.color + '">' +
        '<div class="rb-k">' + r.id + ' <span style="opacity:.65">' + r.name + '</span></div>' +
        '<div class="rb-v">' + own + '/' + total + '</div>' +
        '<div class="bar"><i style="width:' + (total ? (own / total) * 100 : 0) + '%"></i></div></div>'
    }).join('')

    const gameRows = Object.keys(s.games)
      .sort((a, b) => s.games[b].total - s.games[a].total || a.localeCompare(b, 'zh-CN'))
      .map((g) => {
        const v = s.games[g]
        const done = v.complete
        const claimed = !!S.gameRewards[g]
        let action = ''
        if (done) {
          if (v.total < 3) action = '<span class="pnum">已集齐</span>'
          else if (claimed) action = '<span class="pnum">奖励已领取</span>'
          else action = '<button class="btn small gold" data-act="claim" data-game="' + esc(g) + '">领取集齐奖励</button>'
        }
        return '<div class="prog-row' + (done ? ' done' : '') + '">' +
          '<span class="pname">' + esc(g) + '</span>' +
          '<div class="bar"><i style="width:' + (v.total ? (v.own / v.total) * 100 : 0) + '%"></i></div>' +
          '<span class="pnum">' + v.own + '/' + v.total + '</span>' + action + '</div>'
      }).join('')

    const artists = Object.keys(s.artists)
      .filter((a) => s.artists[a].total >= 2)
      .sort((a, b) => (s.artists[b].own - s.artists[a].own) || (s.artists[b].total - s.artists[a].total))
      .slice(0, 10)
    const artistRows = artists.length ? artists.map((a) => {
      const v = s.artists[a]
      return '<div class="prog-row"><span class="pname">' + esc(a) + '</span>' +
        '<div class="bar"><i style="width:' + (v.total ? (v.own / v.total) * 100 : 0) + '%"></i></div>' +
        '<span class="pnum">' + v.own + '/' + v.total + '</span></div>'
    }).join('') : '<div class="hint">抽到足够的卡后，这里会显示曲师收集进度。</div>'

    const statusSeg = [['all', '全部'], ['own', '已收录'], ['miss', '未收录']].map(([v, label]) =>
      '<button data-act="status" data-v="' + v + '" class="' + (bookFilter.status === v ? 'on' : '') + '">' + label + '</button>').join('')

    $('#pane-book').innerHTML =
      '<div class="book-summary"><div class="big-progress">' +
      '<div class="bp-top"><span>总收集</span><b>' + s.uniq + ' / ' + s.totalCards + '</b></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="rarity-bars">' + rarityBars + '</div></div>' +
      '<div class="filters">' +
      '<div class="seg">' + statusSeg + '</div>' +
      '<select data-filter="rarity">' + selectOptions(D.rarities.map((r) => r.id), bookFilter.rarity, '全部稀有度') + '</select>' +
      '<select data-filter="game">' + selectOptions(allGames(), bookFilter.game, '全部音游') + '</select>' +
      '<select data-filter="tag">' + selectOptions(allTags(), bookFilter.tag, '全部标签') + '</select>' +
      '<input type="search" id="bookSearch" placeholder="搜曲名或曲师" value="' + esc(bookFilter.q) + '">' +
      '</div>' +
      '<div class="card-grid" id="bookGrid"></div>' +
      '<h3 class="sec">音游进度</h3><div class="prog-list">' + gameRows + '</div>' +
      '<h3 class="sec">曲师收集</h3><div class="prog-list">' + artistRows + '</div>'
    renderBookGrid()
  }

  function cardBody(card, badge) {
    const r = RARITY[card.rarity]
    const games = card.games.slice(0, 2).map((g) => '<span class="gchip">' + esc(g) + '</span>').join('') +
      (card.games.length > 2 ? '<span class="gchip">+' + (card.games.length - 2) + '</span>' : '')
    return '<span class="rchip">' + card.rarity + '</span>' + (badge || '') +
      '<div class="cname">' + esc(card.name) + '</div>' +
      '<div class="cartist">' + esc(card.artist) + '</div>' +
      '<div class="cgames">' + games + '</div>'
  }

  function renderBookGrid() {
    const grid = $('#bookGrid')
    if (!grid) return
    const q = bookFilter.q.trim().toLowerCase()
    const list = D.cards.filter((c) => {
      const owned = (S.owned[c.id] || 0) > 0
      if (bookFilter.status === 'own' && !owned) return false
      if (bookFilter.status === 'miss' && owned) return false
      if (bookFilter.rarity !== 'all' && c.rarity !== bookFilter.rarity) return false
      if (bookFilter.game !== 'all' && c.games.indexOf(bookFilter.game) < 0) return false
      if (bookFilter.tag !== 'all' && (c.tags || []).indexOf(bookFilter.tag) < 0) return false
      if (q && (c.name + ' ' + c.artist).toLowerCase().indexOf(q) < 0) return false
      return true
    })
    if (!list.length) {
      grid.innerHTML = '<div class="hint">没有符合条件的卡。</div>'
      return
    }
    grid.innerHTML = list.map((c) => {
      const r = RARITY[c.rarity]
      const owned = (S.owned[c.id] || 0) > 0
      if (!owned) {
        return '<div class="card locked" data-r="' + c.rarity + '" style="--rc:' + r.color + '">' +
          '<span class="rchip">' + c.rarity + '</span><div class="qmark">?</div>' +
          '<div class="cname">未收录</div></div>'
      }
      return '<button class="card" data-r="' + c.rarity + '" data-act="card" data-card="' + c.id +
        '" style="--rc:' + r.color + '">' + cardBody(c) + '</button>'
    }).join('')
  }

  /* ── 成就 ─────────────────────────────────────────── */
  function renderAch() {
    const s = G.stats(S)
    const doneAll = Object.keys(S.achievements).length
    const head = '<div class="big-progress"><div class="bp-top"><span>成就</span><b>' +
      doneAll + ' / ' + D.achievements.length + '</b></div>' +
      '<div class="bar"><i style="width:' + (doneAll / D.achievements.length) * 100 + '%"></i></div></div>'

    const cats = ['抽卡', '收集', '稀有度', '游戏', '里程碑']
    const groups = cats.map((cat) => {
      const list = D.achievements.filter((a) => a.cat === cat)
      const rows = list.map((a) => {
        const pr = a.prog(s)
        const cur = Math.min(pr[0], pr[1])
        const max = pr[1] || 1
        const done = !!S.achievements[a.id]
        const rew = []
        if (a.reward && a.reward.dust) rew.push('<span class="chip-r dust">+' + a.reward.dust + ' 星屑</span>')
        for (const pair of (a.reward && a.reward.packs) || []) {
          const p = G.packById(pair[0])
          rew.push('<span class="chip-r">' + esc(p ? p.name : pair[0]) + '×' + pair[1] + '</span>')
        }
        return '<div class="ach' + (done ? ' done' : '') + '">' +
          '<div class="a-main"><div class="a-name">' + esc(a.name) + '</div>' +
          '<div class="a-desc">' + esc(a.desc) + '</div></div>' +
          '<div class="a-prog"><div class="bar"><i style="width:' + (cur / max) * 100 + '%"></i></div>' +
          '<span class="pnum">' + cur + '/' + max + '</span></div>' +
          '<div class="reward">' + rew.join('') + '</div>' +
          '<div class="state">' + (done ? '已达成' : '进行中') + '</div></div>'
      }).join('')
      return '<h3 class="sec">' + cat + '</h3><div class="ach-group">' + rows + '</div>'
    }).join('')

    $('#pane-ach').innerHTML = head + groups
  }

  /* ── 存档页 ───────────────────────────────────────── */
  function renderSave() {
    const s = G.stats(S)
    const done = Object.keys(S.achievements).length
    const items = [
      ['总抽卡', S.pulls.total + ' 张'],
      ['不同曲目', s.uniq + ' / ' + s.totalCards],
      ['星屑余额', fmt(S.dust)],
      ['累计花费', fmt(S.spent)],
      ['成就', done + ' / ' + D.achievements.length],
      ['连续签到', S.daily.streak + ' 天'],
      ['收藏等级', 'Lv.' + S.level],
      ['抽到 UR', S.pulls.byRarity.UR + ' 张']
    ].map(([k, v]) => '<div class="stat"><div class="s-k">' + k + '</div><div class="s-v">' + v + '</div></div>').join('')

    $('#pane-save').innerHTML =
      '<h3 class="sec">统计</h3><div class="stat-grid">' + items + '</div>' +
      '<div class="panel"><h4>存档</h4>' +
      '<textarea id="saveText" spellcheck="false" placeholder="点「导出」把存档放进这里；也可以把备份粘进来再点「导入」。"></textarea>' +
      '<div class="row">' +
      '<button class="btn" data-act="export">导出到文本框</button>' +
      '<button class="btn" data-act="copy">复制</button>' +
      '<button class="btn primary" data-act="import">导入</button>' +
      '<button class="btn danger" id="resetBtn" data-act="reset">重置存档</button>' +
      '</div>' +
      '<div class="hint">存档保存在浏览器本地。换设备或清缓存前记得导出备份。</div></div>' +
      '<div class="panel"><h4>说明</h4><div class="hint">曲目与收录信息按公开资料整理，稀有度按曲目在音游圈的地位划分，和谱面难度无关。抽卡只影响收藏，不涉及真实消费。</div></div>'
  }

  /* ── 开包动画 ─────────────────────────────────────── */
  function showReveal(res) {
    pending = res
    $('#overlay').hidden = false
    document.body.classList.add('noscroll')
    $('#ovTitle').textContent = res.pack.name
    const box = $('#reveal')
    box.innerHTML = ''
    res.results.forEach((r, i) => {
      const flip = document.createElement('div')
      flip.className = 'flip'
      const badge = r.isNew
        ? '<span class="badge">NEW</span>'
        : (r.refund ? '<span class="badge dup">+' + r.refund + '</span>' : '')
      const card = G.cardById(r.card.id)
      const face = '<div class="card" data-r="' + r.rarity + '" style="--rc:' + RARITY[r.rarity].color + '">' +
        cardBody(card, badge) + '</div>'
      flip.innerHTML = '<div class="inner">' +
        '<div class="face backface"><span>?</span></div>' +
        '<div class="face cardface">' + face + '</div></div>'
      box.appendChild(flip)
      setTimeout(() => flip.classList.add('on'), 140 + i * 120)
    })
    const newCount = res.results.filter((r) => r.isNew).length
    const refund = res.results.reduce((a, r) => a + r.refund, 0)
    $('#ovHint').textContent = '新卡 ' + newCount + ' 张 · 重复返还 ' + refund + ' 星屑 · +' + res.xpGained + ' XP'
  }

  function skipReveal() {
    $$('#reveal .flip').forEach((el) => el.classList.add('on'))
  }

  function closeReveal() {
    if (!pending) return
    const res = pending
    pending = null
    $('#overlay').hidden = true
    document.body.classList.remove('noscroll')
    const queue = []
    res.levelUps.forEach((l) => {
      queue.push(['level', '收藏等级 → Lv.' + l.level + '，+' + l.dust + ' 星屑' + (l.pack ? '，常驻卡包 ×1' : '')])
    })
    res.achievements.forEach((a) => queue.push(['ach', '成就达成：' + a.name]))
    queue.forEach(([kind, text], i) => {
      setTimeout(() => toast(text, kind, 3200), 120 + i * 300)
    })
  }

  /* ── 卡牌详情 ─────────────────────────────────────── */
  function openCard(id) {
    const c = G.cardById(id)
    if (!c) return
    const r = RARITY[c.rarity]
    const owned = S.owned[id] || 0
    $('#modalCard').innerHTML =
      '<div class="m-head"><span class="rchip" style="background:' + r.color + '">' + r.id + ' ' + r.name + '</span>' +
      '<span class="sp"></span>' +
      '<button class="btn small ghost" data-act="modal-close">关闭</button></div>' +
      '<div class="m-name">' + esc(c.name) + '</div>' +
      '<div class="m-artist">' + esc(c.artist) + '</div>' +
      '<div class="m-body">' +
      '<div class="m-note">' + esc(c.note) + '</div>' +
      '<div class="m-row"><span class="m-label">收录</span>' +
      c.games.map((g) => '<span class="m-chip">' + esc(g) + '</span>').join('') + '</div>' +
      '<div class="m-row"><span class="m-label">标签</span>' +
      ((c.tags && c.tags.length) ? c.tags.map((t) => '<span class="m-chip">' + esc(t) + '</span>').join('') : '<span class="m-count">无</span>') + '</div>' +
      '<div class="m-count">持有 ' + owned + ' 张 · 重复获得返还 ' + G.refundOf(c.rarity) + ' 星屑</div>' +
      '</div>'
    $('#modal').hidden = false
  }

  function closeModal() { $('#modal').hidden = true }

  /* ── toast ───────────────────────────────────────── */
  function toast(text, kind, ms) {
    const el = document.createElement('div')
    el.className = 'toast' + (kind ? ' ' + kind : '')
    el.textContent = text
    $('#toasts').appendChild(el)
    setTimeout(() => {
      el.style.transition = 'opacity .22s'
      el.style.opacity = '0'
      setTimeout(() => el.remove(), 240)
    }, ms || 2600)
  }

  /* ── 操作 ─────────────────────────────────────────── */
  function renderAll() {
    renderHud()
    renderPull()
    renderBook()
    renderAch()
    renderSave()
  }

  function switchTab(next) {
    tab = next
    $$('#tabs .tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === next))
    ;['pull', 'book', 'ach', 'save'].forEach((key) => {
      const pane = $('#pane-' + key)
      if (pane) pane.classList.toggle('on', key === next)
    })
  }

  function doPull(packId) {
    let res
    try {
      res = G.draw(S, packId)
    } catch (e) {
      toast(e.message, 'err')
      return
    }
    G.save(S)
    renderAll()
    showReveal(res)
  }

  function claimGame(game) {
    try {
      const reward = G.claimGameReward(S, game)
      G.save(S)
      renderAll()
      toast('领取 ' + game + ' 集齐奖励：+' + reward.dust + ' 星屑', 'ok')
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  function exportSave() {
    const ta = $('#saveText')
    if (!ta) return
    ta.value = G.exportSave(S)
    ta.focus()
    ta.select()
    toast('已导出到文本框', 'ok')
  }

  async function copySave() {
    const ta = $('#saveText')
    if (!ta) return
    if (!ta.value) ta.value = G.exportSave(S)
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(ta.value)
      } else {
        ta.focus()
        ta.select()
        document.execCommand('copy')
      }
      toast('已复制', 'ok')
    } catch (e) {
      toast('复制失败，手动选中吧', 'err')
    }
  }

  function importSave() {
    const ta = $('#saveText')
    if (!ta || !ta.value.trim()) {
      toast('先把存档粘进文本框', 'err')
      return
    }
    try {
      S = G.importSave(ta.value.trim())
      G.save(S)
      renderAll()
      toast('导入成功', 'ok')
    } catch (e) {
      toast('导入失败：' + e.message, 'err')
    }
  }

  function handleReset(btn) {
    if (!resetArmed) {
      resetArmed = 1
      btn.textContent = '再点一次确认'
      btn.classList.add('gold')
      clearTimeout(resetTimer)
      resetTimer = setTimeout(() => {
        resetArmed = 0
        btn.textContent = '重置存档'
        btn.classList.remove('gold')
      }, 4000)
      return
    }
    resetArmed = 0
    S = G.reset()
    G.save(S)
    renderAll()
    toast('存档已重置', 'ok')
  }

  /* ── 事件 ─────────────────────────────────────────── */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]')
    if (!el) return
    const act = el.dataset.act
    if (act === 'tab') switchTab(el.dataset.tab)
    else if (act === 'pull') doPull(el.dataset.pack)
    else if (act === 'card') openCard(el.dataset.card)
    else if (act === 'claim') claimGame(el.dataset.game)
    else if (act === 'skip') skipReveal()
    else if (act === 'done') closeReveal()
    else if (act === 'modal-close') closeModal()
    else if (act === 'status') { bookFilter.status = el.dataset.v; renderBook() }
    else if (act === 'export') exportSave()
    else if (act === 'copy') copySave()
    else if (act === 'import') importSave()
    else if (act === 'reset') handleReset(el)
  })

  document.addEventListener('change', (e) => {
    const f = e.target.dataset ? e.target.dataset.filter : null
    if (!f) return
    bookFilter[f] = e.target.value
    renderBookGrid()
  })

  document.addEventListener('input', (e) => {
    if (e.target.id !== 'bookSearch') return
    bookFilter.q = e.target.value
    clearTimeout(searchTimer)
    searchTimer = setTimeout(renderBookGrid, 120)
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal()
  })

  renderAll()
  switchTab('pull')
})()
