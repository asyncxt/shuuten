/* Gametest01 · 界面与交互 */
;(function () {
  'use strict'

  const D = window.GameData
  const L = window.GameLogic
  const byId = (id) => document.getElementById(id)

  const STAT_META = [
    { k: 'hp', label: '❤️ 生命', max: 700 },
    { k: 'atk', label: '⚔️ 攻击', max: 100 },
    { k: 'def', label: '🛡️ 防御', max: 50 },
    { k: 'spd', label: '💨 速度', max: 45 },
    { k: 'crit', label: '🎯 暴击', max: 65 }
  ]
  const ZERO = { hp: 0, atk: 0, def: 0, spd: 0, crit: 0 }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const pct = (v, max) => Math.max(2, Math.min(100, Math.round((v / max) * 100)))

  let state = loadState()
  let tab = 'home'
  let battle = null
  let toastTimer = 0

  // ── 存档 ──
  function loadState() {
    try {
      const raw = localStorage.getItem(D.SAVE_KEY)
      if (!raw) return L.newState()
      const s = JSON.parse(raw)
      if (!s || s.version !== 1) return L.newState()
      const base = L.newState()
      return Object.assign(base, s, {
        player: Object.assign(base.player, s.player || {}),
        bonus: Object.assign({}, ZERO, s.bonus || {}),
        stats: Object.assign(base.stats, s.stats || {}),
        inventory: s.inventory || {},
        extra: Array.isArray(s.extra) ? s.extra : []
      })
    } catch (e) {
      return L.newState()
    }
  }

  function saveState() {
    try {
      localStorage.setItem(D.SAVE_KEY, JSON.stringify(state))
    } catch (e) { /* 隐私模式下写不进去就算了 */ }
  }

  function toast(msg) {
    const t = byId('toast')
    t.textContent = msg
    t.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800)
  }

  // ── 顶部 ──
  function renderHud() {
    const p = state.player
    const c = L.charById(state.selected)
    byId('pname').textContent = p.name
    byId('plv').textContent = 'Lv.' + p.level
    byId('avatar').textContent = c ? c.icon : '☀️'
    byId('coins').textContent = '🪙 ' + p.coins
    byId('tickets').textContent = '🎟️ ' + p.tickets

    const need = L.needExp(p.level)
    const maxed = p.level >= L.MAX_LEVEL
    byId('xpFill').style.width = (maxed ? 100 : Math.min(100, (p.exp / need) * 100)) + '%'
    byId('xpText').textContent = maxed ? '已满级' : '经验 ' + p.exp + ' / ' + need
  }

  // ── 主页 ──
  function renderHome() {
    const s = state
    const c = L.charById(s.selected)
    const st = L.statsOf(s, s.selected)
    const base = L.statsOf(Object.assign({}, s, { bonus: ZERO }), s.selected)
    const unlockedByDraw = s.extra.indexOf(c.id) >= 0 && s.player.level < c.unlockLevel

    const chips = D.CHARACTERS.map((ch) => {
      const un = L.isUnlocked(s, ch.id)
      return '<div class="chip ' + (ch.id === s.selected ? 'on ' : '') + (un ? '' : 'locked') +
        '" data-act="select" data-char="' + ch.id + '">' +
        '<span class="ci">' + ch.icon + '</span>' +
        '<span class="cn">' + esc(ch.name) + '</span>' +
        (un ? '' : '<span class="lk">🔒' + ch.unlockLevel + '</span>') +
        '</div>'
    }).join('')

    const stats = STAT_META.map((m) => {
      const v = st[m.k]
      const b = +(v - base[m.k]).toFixed(1)
      return '<div class="stat"><span class="k">' + m.label + '</span>' +
        '<span class="bar"><i style="width:' + pct(v, m.max) + '%"></i></span>' +
        '<span class="v">' + v + (b > 0 ? '<em>+' + b + '</em>' : '') + '</span></div>'
    }).join('')

    const lockText = L.isUnlocked(s, c.id)
      ? (unlockedByDraw ? '抽卡提前解锁' : 'Lv.' + c.unlockLevel + ' 解锁')
      : '🔒 需要玩家 Lv.' + c.unlockLevel

    return '' +
      '<div class="card">' +
        '<h3>玩家</h3>' +
        '<div class="muted">改个名字吧，最多 12 个字。</div>' +
        '<div class="name-row">' +
          '<input id="nameInput" maxlength="12" value="' + esc(s.player.name) + '" placeholder="玩家名字">' +
          '<button class="btn" data-act="save-name">改名</button>' +
        '</div>' +
      '</div>' +

      '<div class="chars">' + chips + '</div>' +

      '<div class="card">' +
        '<div class="hero">' +
          '<div class="big">' + c.icon + '</div>' +
          '<div><h2>' + esc(c.name) + '</h2><div class="en">' + c.en + '</div></div>' +
          '<div class="sp"></div>' +
          '<span class="muted">' + lockText + '</span>' +
        '</div>' +
        '<div class="muted">' + esc(c.desc) + '</div>' +
        '<div class="stats">' + stats + '</div>' +
        '<div class="skill">' +
          '<div class="st">技能 · ' + esc(c.skill.name) + '（每 ' + c.skill.cd + ' 回合）</div>' +
          '<div class="sd">' + esc(c.skill.desc) + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="row"><div>' +
          '<h3>成长记录</h3>' +
          '<div class="muted">抽卡 ' + s.stats.pulls + ' 次 · 胜 ' + s.stats.wins + ' 负 ' + s.stats.losses +
          ' · 怪物等级 Lv.' + L.monsterLevel(s) + '</div>' +
        '</div><div class="sp"></div>' +
        '<button class="btn ghost" data-act="tab" data-tab="battle">去挑战</button></div>' +
      '</div>'
  }

  // ── 强化 ──
  function renderTrain() {
    const inv = state.inventory
    const owned = D.ITEMS.filter((i) => (inv[i.id] || 0) > 0)

    const bonusRows = STAT_META.map((m) => {
      const v = state.bonus[m.k]
      return '<div class="item"><span class="ico">' + m.label.split(' ')[0] + '</span>' +
        '<div class="info"><b>' + m.label.split(' ')[1] + '</b><span>道具累计加成</span></div>' +
        '<div class="right own">+' + (+v.toFixed(1)) + '</div></div>'
    }).join('')

    const itemRows = owned.length
      ? owned.map((it) => {
          const n = inv[it.id]
          return '<div class="item"><span class="ico">' + it.icon + '</span>' +
            '<div class="info"><b>' + esc(it.name) + ' ×' + n + '</b><span>' + esc(it.desc) + '</span></div>' +
            '<div class="right"><button class="btn primary" data-act="use" data-item="' + it.id + '">使用</button></div></div>'
        }).join('')
      : '<div class="muted" style="padding:8px 0">背包是空的，去商店买点道具，或者挑战拿奖励。</div>'

    return '' +
      '<div class="card">' +
        '<h3>全体属性加成</h3>' +
        '<div class="muted">道具的加成对所有角色都生效，换角色不会丢。</div>' +
        bonusRows +
      '</div>' +
      '<div class="card">' +
        '<h3>背包</h3>' +
        '<div class="muted">用掉才会生效，进阶卡直接用，抽卡券记得留着抽卡。</div>' +
        itemRows +
      '</div>'
  }

  // ── 商店 ──
  function renderShop() {
    const rows = D.ITEMS.map((it) => {
      const afford = state.player.coins >= it.price
      return '<div class="item"><span class="ico">' + it.icon + '</span>' +
        '<div class="info"><b>' + esc(it.name) + '</b><span>' + esc(it.desc) + '</span></div>' +
        '<div class="right"><span class="cost">🪙 ' + it.price + '</span>' +
        '<button class="btn' + (afford ? ' primary' : '') + '" data-act="buy" data-item="' + it.id + '"' +
        (afford ? '' : ' disabled') + '>购买</button></div></div>'
    }).join('')

    return '' +
      '<div class="card">' +
        '<div class="row"><h3>道具商店</h3><div class="sp"></div><span class="cost">🪙 ' + state.player.coins + '</span></div>' +
        '<div class="muted">金币从挑战里来；抽卡券也可以直接买。</div>' +
        rows +
      '</div>'
  }

  // ── 抽卡 ──
  function renderGacha() {
    const t = state.player.tickets
    const locked = D.CHARACTERS.filter((c) => !L.isUnlocked(state, c.id))
    const lockedRows = locked.length
      ? locked.map((c) =>
          '<div class="item"><span class="ico">' + c.icon + '</span>' +
          '<div class="info"><b>' + esc(c.name) + '</b><span>' + esc(c.desc) + '</span></div>' +
          '<div class="right own">Lv.' + c.unlockLevel + ' 解锁</div></div>'
        ).join('')
      : '<div class="muted" style="padding:8px 0">已经全部解锁了。</div>'

    return '' +
      '<div class="card">' +
        '<div class="row"><h3>抽卡</h3><div class="sp"></div><span class="cost">🎟️ ' + t + '</span></div>' +
        '<div class="muted">抽卡券从挑战奖励、商店购买或抽卡本身获得。抽到重复角色会返还金币和券。</div>' +
        '<div class="pull-btns">' +
          '<button class="btn primary" data-act="pull" data-times="1"' + (t < 1 ? ' disabled' : '') + '>单抽<br><small>1 张券</small></button>' +
          '<button class="btn primary" data-act="pull" data-times="10"' + (t < 10 ? ' disabled' : '') + '>十连<br><small>10 张券</small></button>' +
        '</div>' +
        '<div class="rates">' +
          '角色 6%（没解锁的优先）· 金币 24% · 抽卡券 10% · 道具 60%<br>' +
          '角色：光 / 対立 / サヤ / ラグランジュ / マヤ<br>' +
          '已抽 ' + state.stats.pulls + ' 次' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h3>还没解锁的角色</h3>' + lockedRows +
      '</div>'
  }

  // ── 挑战 ──
  function renderBattlePane() {
    const cards = D.MONSTERS.map((m, i) => {
      const ms = L.monsterStats(state, i)
      const rw = L.monsterRewardPreview(state, i)
      return '<div class="mon">' +
        '<div class="mh"><div class="mi">' + m.icon + '</div>' +
        '<div><div class="mn">' + esc(m.name) + '</div><div class="ml">Lv.' + ms.level + ' · ' + esc(m.desc) + '</div></div>' +
        '<div class="sp" style="flex:1"></div></div>' +
        '<div class="ms">❤️ <b>' + ms.hp + '</b> · ⚔️ <b>' + ms.atk + '</b> · 🛡️ <b>' + ms.def + '</b> · 💨 <b>' + ms.spd + '</b></div>' +
        '<div class="mr">奖励 🪙 <b>' + rw.coins + '</b> · 经验 <b>' + rw.exp + '</b> · 券 ' + rw.ticketPct + '% · 道具 ' + rw.itemPct + '%</div>' +
        '<button class="btn primary block" data-act="battle" data-idx="' + i + '">挑战</button>' +
        '</div>'
    }).join('')

    const c = L.charById(state.selected)
    return '' +
      '<div class="tier-tip">当前出战：' + c.icon + ' ' + esc(c.name) + '（主页可以换）<br>' +
        '每次胜利后，下一轮的三个怪都会升 1 级，奖励也更高。</div>' +
      cards
  }

  // ── 渲染入口 ──
  function render() {
    renderHud()
    byId('pane-home').innerHTML = renderHome()
    byId('pane-train').innerHTML = renderTrain()
    byId('pane-shop').innerHTML = renderShop()
    byId('pane-gacha').innerHTML = renderGacha()
    byId('pane-battle').innerHTML = renderBattlePane()
    for (const b of byId('tabs').querySelectorAll('button')) {
      b.classList.toggle('on', b.dataset.tab === tab)
    }
    for (const p of document.querySelectorAll('.pane')) {
      p.classList.toggle('on', p.id === 'pane-' + tab)
    }
  }

  function setTab(next) {
    tab = next
    render()
  }

  // ── 战斗 ──
  function startBattle(idx) {
    const res = L.simulateBattle(state, state.selected, idx)
    const m = D.MONSTERS[idx]
    battle = { res, m, i: 0, timer: 0, done: false }

    byId('overlay').hidden = false
    byId('battleTitle').textContent = m.name + ' · Lv.' + res.enemyLevel
    byId('enemyName').textContent = m.name
    byId('playerName').textContent = L.charById(state.selected).name
    byId('blog').innerHTML = ''
    byId('battleHint').textContent = '战斗中…'
    byId('skipBtn').hidden = false
    byId('closeBattle').hidden = true
    setBars(res.playerMaxHp, res.playerMaxHp, res.enemyMaxHp, res.enemyMaxHp)
    step()
  }

  function setBars(php, pmax, ehp, emax) {
    byId('playerBar').style.width = Math.max(0, Math.min(100, (php / pmax) * 100)) + '%'
    byId('enemyBar').style.width = Math.max(0, Math.min(100, (ehp / emax) * 100)) + '%'
    byId('playerHp').textContent = Math.max(0, php) + ' / ' + pmax
    byId('enemyHp').textContent = Math.max(0, ehp) + ' / ' + emax
  }

  function appendLog(text, cls) {
    const blog = byId('blog')
    const div = document.createElement('div')
    div.textContent = text
    if (cls) div.className = cls
    blog.appendChild(div)
    blog.scrollTop = blog.scrollHeight
  }

  function step() {
    if (!battle || battle.done) return
    const res = battle.res
    if (battle.i >= res.log.length) { finishBattle(); return }

    const line = res.log[battle.i]
    const hp = res.hps[battle.i]
    battle.i += 1

    let cls = ''
    if (line.indexOf('🎉') === 0) cls = 'w'
    if (line.indexOf('💀') === 0 || line.indexOf('⏱️') === 0) cls = 'l'
    appendLog(line, cls)
    setBars(hp[0], res.playerMaxHp, hp[1], res.enemyMaxHp)
    battle.timer = setTimeout(step, 320)
  }

  function finishBattle() {
    if (!battle || battle.done) return
    battle.done = true
    clearTimeout(battle.timer)

    const res = battle.res
    const reward = L.applyBattleResult(state, res)
    saveState()
    renderHud()

    if (res.win && reward) {
      let txt = '🎁 获得 ' + reward.coins + ' 金币、' + reward.exp + ' 经验'
      if (reward.ticket) txt += '、抽卡券 ×1'
      if (reward.itemId) txt += '、' + L.itemById(reward.itemId).name + ' ×1'
      appendLog(txt, 'w')
      if (reward.leveled) appendLog('📈 玩家升到 Lv.' + reward.level + '，全体角色属性提升！', 'w')
      if (reward.unlocks && reward.unlocks.length) {
        appendLog('🔓 解锁新角色：' + reward.unlocks.map((id) => L.charById(id).name).join('、'), 'w')
      }
      byId('battleHint').textContent = '胜利！'
    } else {
      appendLog('挑战失败，怪物等级不变，回去练练再来。', 'l')
      byId('battleHint').textContent = '失败'
    }

    byId('skipBtn').hidden = true
    const btn = byId('closeBattle')
    btn.hidden = false
    btn.textContent = res.win ? '收下奖励' : '返回主页'
    render()
  }

  function skipBattle() {
    if (!battle || battle.done) return
    clearTimeout(battle.timer)
    const res = battle.res
    while (battle.i < res.log.length) {
      const line = res.log[battle.i]
      let cls = ''
      if (line.indexOf('🎉') === 0) cls = 'w'
      if (line.indexOf('💀') === 0 || line.indexOf('⏱️') === 0) cls = 'l'
      appendLog(line, cls)
      battle.i += 1
    }
    const last = res.hps[res.hps.length - 1]
    setBars(last[0], res.playerMaxHp, last[1], res.enemyMaxHp)
    finishBattle()
  }

  function closeBattle() {
    byId('overlay').hidden = true
    battle = null
    setTab('home')
  }

  // ── 抽卡结果 ──
  function showPull(results) {
    const rows = results.map((r) => {
      if (r.kind === 'char') {
        const c = L.charById(r.charId)
        return '<div class="gacha-row new"><span class="gi">' + c.icon + '</span>' +
          '<div class="gt">' + esc(c.name) + '<small>新角色！已加入阵容</small></div></div>'
      }
      if (r.kind === 'dupe') {
        const c = L.charById(r.charId)
        return '<div class="gacha-row rare"><span class="gi">' + c.icon + '</span>' +
          '<div class="gt">' + esc(c.name) + '（重复）<small>返还 150 🪙 + 1 🎟️</small></div></div>'
      }
      if (r.kind === 'coins') {
        return '<div class="gacha-row"><span class="gi">🪙</span><div class="gt">金币 ×' + r.amount + '</div></div>'
      }
      if (r.kind === 'ticket') {
        return '<div class="gacha-row"><span class="gi">🎟️</span><div class="gt">抽卡券 ×1</div></div>'
      }
      const it = L.itemById(r.itemId)
      return '<div class="gacha-row"><span class="gi">' + it.icon + '</span>' +
        '<div class="gt">' + esc(it.name) + '<small>' + esc(it.desc) + '</small></div></div>'
    }).join('')

    byId('modalCard').innerHTML = '<h3>抽卡结果</h3>' + rows +
      '<button class="btn primary block" data-act="modal-close" style="margin-top:12px">收下</button>'
    byId('modal').hidden = false
  }

  // ── 事件 ──
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]')
    if (!t) return
    const act = t.dataset.act

    if (act === 'tab') {
      setTab(t.dataset.tab)
    } else if (act === 'select') {
      const id = t.dataset.char
      if (!L.isUnlocked(state, id)) {
        toast('需要玩家 Lv.' + L.charById(id).unlockLevel + ' 才能解锁')
        return
      }
      state.selected = id
      saveState()
      render()
    } else if (act === 'save-name') {
      const v = (byId('nameInput').value || '').trim()
      if (!v) { toast('名字不能为空'); return }
      state.player.name = v.slice(0, 12)
      saveState()
      render()
      toast('名字已保存')
    } else if (act === 'use') {
      const r = L.useItem(state, t.dataset.item)
      if (!r.ok) { toast(r.msg); return }
      saveState()
      render()
      toast(r.msg)
    } else if (act === 'buy') {
      const r = L.buy(state, t.dataset.item)
      if (!r.ok) { toast(r.msg); return }
      saveState()
      render()
      toast('买到了 ' + r.item.name)
    } else if (act === 'pull') {
      const r = L.pull(state, Number(t.dataset.times))
      if (!r.ok) { toast(r.msg); return }
      saveState()
      renderHud()
      showPull(r.results)
    } else if (act === 'battle') {
      startBattle(Number(t.dataset.idx))
    } else if (act === 'skip') {
      skipBattle()
    } else if (act === 'close-battle') {
      closeBattle()
    } else if (act === 'modal-close') {
      byId('modal').hidden = true
      render()
    } else if (act === 'reset') {
      e.preventDefault()
      if (!window.confirm('确定重新开始？当前等级、道具和角色都会清空。')) return
      state = L.newState()
      saveState()
      setTab('home')
      toast('已重新开始')
    }
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.id === 'nameInput') {
      e.preventDefault()
      const v = (e.target.value || '').trim()
      if (!v) { toast('名字不能为空'); return }
      state.player.name = v.slice(0, 12)
      saveState()
      render()
      toast('名字已保存')
    }
  })

  render()
})()
