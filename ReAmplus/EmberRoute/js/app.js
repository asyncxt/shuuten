;(function () {
  'use strict'

  const D = window.EmberData
  const L = window.EmberLogic
  const app = document.getElementById('app')
  const runbar = document.getElementById('runbar')
  const modal = document.getElementById('modal')
  const modalContent = document.getElementById('modalContent')
  const toastEl = document.getElementById('toast')
  const newRunButton = document.getElementById('newRunButton')

  let meta = loadMeta()
  let state = loadRun()
  let selectedKit = 'pilgrim'
  let selectedDifficulty = 0
  let overlay = null
  let codexTab = 'cards'
  let restUpgrade = false
  let toastTimer = null
  let lastScreen = ''
  let lastFocused = null

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
  }

  function loadMeta() {
    const base = L.newMeta()
    try {
      const saved = JSON.parse(localStorage.getItem(D.META_KEY) || 'null')
      if (!saved || saved.version !== 1) return base
      return Object.assign(base, saved, {
        codex: Object.assign(base.codex, saved.codex || {}),
        unlockedKits: Array.isArray(saved.unlockedKits) ? saved.unlockedKits : ['pilgrim'],
        bosses: Array.isArray(saved.bosses) ? saved.bosses : []
      })
    } catch (error) {
      return base
    }
  }

  function loadRun() {
    try {
      const saved = JSON.parse(localStorage.getItem(D.SAVE_KEY) || 'null')
      if (!saved || saved.version !== 1 || !L.kitById(saved.kitId) || !Array.isArray(saved.deck)) return null
      if (!saved.stats || !Array.isArray(saved.stats.encountered)) return null
      return saved
    } catch (error) {
      return null
    }
  }

  function saveAll() {
    try {
      localStorage.setItem(D.META_KEY, JSON.stringify(meta))
      if (state) localStorage.setItem(D.SAVE_KEY, JSON.stringify(state))
      else localStorage.removeItem(D.SAVE_KEY)
    } catch (error) {}
  }

  function toast(message) {
    if (!message) return
    clearTimeout(toastTimer)
    toastEl.textContent = message
    toastEl.classList.add('show')
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400)
  }

  function afterAction(result) {
    if (!result || !result.ok) {
      toast(result && result.msg || '现在不能这样做')
      return
    }
    if (state) meta = L.recordMeta(meta, state)
    saveAll()
    render()
    toast(result.msg)
  }

  function percent(value, max) {
    return Math.max(0, Math.min(100, max > 0 ? value / max * 100 : 0))
  }

  function typeName(type) {
    return { attack: '攻击', skill: '技能', power: '能力', curse: '诅咒' }[type] || type
  }

  function rarityName(rarity) {
    return { starter: '初始', common: '普通', uncommon: '罕见', rare: '稀有', curse: '诅咒' }[rarity] || rarity
  }

  function cardHtml(instance, options) {
    const opts = options || {}
    const card = L.cardInfo(instance)
    const tag = opts.action ? 'button' : 'div'
    const action = opts.action ? ` data-act="${opts.action}"` : ''
    const uid = opts.action === 'play' || opts.action === 'rest-upgrade' || opts.action === 'shop-remove' ? ` data-uid="${card.uid}"` : ''
    const index = opts.index != null ? ` data-index="${opts.index}"` : ''
    const disabled = opts.disabled ? ' disabled' : ''
    const aria = ` aria-label="${esc(card.name + '，' + card.cost + ' 费。' + card.desc)}"`
    return `<${tag} class="game-card ${card.type} ${card.rarity}"${action}${uid}${index}${disabled}${aria}>
      <span class="card-top"><span class="card-cost">${card.cost === 99 ? '—' : card.cost}</span><span class="card-name">${esc(card.name)}</span>${opts.hotkey ? `<span class="card-hotkey">${opts.hotkey}</span>` : ''}</span>
      <span class="card-desc">${esc(card.desc)}</span>
      <span class="card-bottom"><span>${typeName(card.type)}</span><span>${opts.footer || rarityName(card.rarity)}</span></span>
    </${tag}>`
  }

  function relicHtml(id, options) {
    const relic = L.relicById(id)
    const opts = options || {}
    const tag = opts.action ? 'button' : 'div'
    return `<${tag} class="relic-card"${opts.action ? ` data-act="${opts.action}" data-index="${opts.index}"` : ''}${opts.disabled ? ' disabled' : ''}>
      <span class="relic-head"><span class="relic-mark">${esc(relic.mark)}</span><span><h3>${esc(relic.name)}</h3><span class="rarity">${rarityName(relic.rarity)}遗物</span></span></span>
      <p>${esc(relic.desc)}</p>${opts.footer ? `<p class="small" style="color:var(--ember)">${esc(opts.footer)}</p>` : ''}
    </${tag}>`
  }

  function statusHtml(items) {
    const visible = items.filter((item) => item[1])
    if (!visible.length) return '<div class="status-list"><span class="faint small">无状态</span></div>'
    return '<div class="status-list">' + visible.map((item) => `<span class="status ${item[2] || ''}">${esc(item[0])} ${esc(item[1])}</span>`).join('') + '</div>'
  }

  function renderRunbar() {
    newRunButton.hidden = !state
    if (!state) {
      runbar.innerHTML = ''
      runbar.hidden = true
      return
    }
    runbar.hidden = false
    const act = D.ACTS[state.act]
    runbar.innerHTML = `
      <div class="run-location"><b>${esc(act.name)}</b><small>${esc(D.DIFFICULTIES[state.difficulty].name)} · 第 ${Math.min(21, state.act * 7 + state.row + 1)} / 21 步</small></div>
      <span class="run-stat hp"><small>生命</small><b>${state.hp} / ${state.maxHp}</b></span>
      <span class="run-stat gold"><small>金币</small><b>${state.gold}</b></span>
      <span class="run-stat"><small>牌组</small><b>${state.deck.length}</b></span>
      <div class="mini-actions"><button class="mini-button" data-act="deck">牌组</button><button class="mini-button" data-act="relics">遗物 ${state.relics.length}</button></div>`
  }

  function renderStart() {
    const unlocked = meta.unlockedKits
    if (unlocked.indexOf(selectedKit) < 0) selectedKit = 'pilgrim'
    selectedDifficulty = Math.min(selectedDifficulty, meta.maxDifficulty || 0)
    return `
      <section class="panel intro">
        <div class="intro-content"><div class="eyebrow">A SOLITARY DECKBUILDING JOURNEY</div><h1>长夜未尽，<br>余烬仍行。</h1>
          <p class="lead">看清敌人的下一步，在攻击与防守之间作出取舍。穿过灰港、镜廊与长夜，把一副单薄的基础牌，打磨成只属于你的战法。</p>
          <div class="intro-features"><span>三幕随机路线</span><span>28 张非诅咒牌</span><span>20 件构筑遗物</span><span>本地断点续玩</span></div>
        </div>
      </section>
      <div class="meta-strip">
        <div class="meta-stat"><b>${meta.runs}</b><small>结束旅途</small></div><div class="meta-stat"><b>${meta.wins}</b><small>完整通关</small></div>
        <div class="meta-stat"><b>${Math.min(21, meta.bestFloor)} / 21</b><small>最远脚步</small></div><div class="meta-stat"><b>${meta.codex.cards.length + meta.codex.relics.length}</b><small>图鉴发现</small></div>
      </div>
      <section class="panel">
        <div class="section-heading"><div><div class="eyebrow">CHOOSE A PATH</div><h2>选择道标</h2><p>解锁的是不同玩法，不是永久数值加成；每次旅途都从同一条公平起跑线开始。</p></div></div>
        <div class="setup-grid">${D.KITS.map((kit) => {
          const open = unlocked.indexOf(kit.id) >= 0
          return `<button class="kit-card ${selectedKit === kit.id ? 'selected' : ''} ${open ? '' : 'locked'}" data-act="select-kit" data-kit="${kit.id}"${open ? '' : ' disabled'} aria-pressed="${selectedKit === kit.id}">
            <span class="kit-mark">${esc(kit.mark)}</span><h3>${esc(kit.name)} <span class="faint small">${kit.maxHp} 生命</span></h3><div class="kit-sub">${esc(kit.subtitle)}</div><p>${esc(kit.desc)}</p><span class="kit-unlock">${open ? esc(L.relicById(kit.relic).name + ' · ' + L.relicById(kit.relic).desc) : '解锁：' + esc(kit.unlock)}</span>
          </button>`
        }).join('')}</div>
        <div class="start-controls">
          <div class="field"><label for="difficulty">旅途难度</label><select id="difficulty">${D.DIFFICULTIES.map((difficulty, index) => `<option value="${index}"${index === selectedDifficulty ? ' selected' : ''}${index > meta.maxDifficulty ? ' disabled' : ''}>${esc(difficulty.name)} · ${esc(difficulty.desc)}</option>`).join('')}</select><small>通关后解锁下一档难度。</small></div>
          <div class="field"><label for="seed">旅途种子（可选）</label><input id="seed" maxlength="32" placeholder="留空则随机" autocomplete="off"><small>相同种子、道标与选择会生成相同路线。</small></div>
          <button class="primary" data-act="start">踏入灰港</button>
        </div>
      </section>`
  }

  function renderRoute() {
    const act = D.ACTS[state.act]
    const nodes = L.getRouteOptions(state)
    return `<section class="panel">
      <div class="section-heading"><div><div class="eyebrow">ACT ${state.act + 1} / 3</div><h1>${esc(act.name)}</h1><p>${esc(act.subtitle)}</p></div><span class="muted small">本幕第 ${state.row + 1} / 7 步</span></div>
      <div class="progress-track" aria-label="本幕进度">${state.map.map((_, index) => `<span class="progress-step ${index < state.row ? 'done' : index === state.row ? 'current' : ''}"></span>`).join('')}</div>
      <div class="route-grid count-${nodes.length}">${nodes.map((node) => {
        const type = D.NODE_TYPES[node.type]
        const enemy = node.enemyId ? L.enemyById(node.enemyId) : null
        return `<button class="node-card ${node.type}" data-act="enter-node" data-node="${node.id}"><span class="node-mark">${esc(type.mark)}</span><h3>${esc(type.name)}</h3>${enemy ? `<span class="node-enemy">${esc(enemy.name)} · 基础生命 ${enemy.hp}</span>` : ''}<p>${esc(type.desc)}</p></button>`
      }).join('')}</div>
      <p class="route-note">路线只能向前。精英更强但必给遗物；跳过一个不喜欢的节点，有时比硬闯更明智。</p>
    </section>`
  }

  function renderBattle() {
    const battle = state.battle
    const enemy = L.enemyById(battle.enemyId)
    const intent = L.intentInfo(state)
    const hand = battle.hand.map((uid) => state.deck.find((card) => card.uid === uid)).filter(Boolean)
    return `<div class="combat-grid">
      <div class="combat-main">
        <section class="panel battle-stage">
          <div class="enemy-zone">
            <div class="enemy-figure" aria-hidden="true">${esc(enemy.mark)}</div>
            <div><div class="enemy-title"><h2>${esc(enemy.name)}</h2>${battle.phase > 0 ? `<span class="phase-tag">阶段 ${battle.phase + 1}</span>` : ''}</div>
              <div class="intent"><b>下一步：${esc(intent.name)}</b><span>${esc(intent.desc)}</span></div>
              <div class="hp-line"><span>敌方生命</span><b>${Math.max(0, battle.enemyHp)} / ${battle.enemyMaxHp}${battle.enemyBlock ? ' · 格挡 ' + battle.enemyBlock : ''}</b></div><div class="bar enemy" role="progressbar" aria-label="敌方生命" aria-valuenow="${Math.max(0, battle.enemyHp)}" aria-valuemax="${battle.enemyMaxHp}"><i style="width:${percent(battle.enemyHp, battle.enemyMaxHp)}%"></i></div>
              ${statusHtml([['力量', battle.enemyStrength, 'good'], ['虚弱', battle.enemyWeak, 'bad'], ['易伤', battle.enemyVulnerable, 'bad'], ['灼烧', battle.enemyBurn, 'bad']])}
            </div>
          </div>
          <div class="player-zone">
            <div class="player-summary"><div><div class="player-name">${esc(L.kitById(state.kitId).name)}</div><div class="hp-line"><span>生命</span><b>${state.hp} / ${state.maxHp}</b></div><div class="bar" role="progressbar" aria-label="玩家生命" aria-valuenow="${state.hp}" aria-valuemax="${state.maxHp}"><i style="width:${percent(state.hp, state.maxHp)}%"></i></div></div>
              <div class="block-orb"><b>${battle.playerBlock}</b><small>格挡</small></div><div class="energy-orb"><b>${battle.energy}</b><small>能量</small></div>
            </div>
            ${statusHtml([['力量', battle.playerStrength, 'good'], ['虚弱', battle.playerWeak, 'bad'], ['易伤', battle.playerVulnerable, 'bad'], ['灼烧', battle.playerBurn, 'bad'], ['荆棘', battle.playerThorns, 'good'], ['每回合抽牌+', battle.drawPerTurn, 'good'], ['每回合格挡+', battle.blockPerTurn, 'good']])}
          </div>
          <div class="battle-controls"><span class="turn-label">第 ${battle.turn} 回合 · 先出牌，再结束回合</span><div class="pile-counts"><button class="mini-button" data-act="pile-draw">抽牌 ${battle.drawPile.length}</button><button class="mini-button" data-act="pile-discard">弃牌 ${battle.discard.length}</button></div><button class="primary" data-act="end-turn">结束回合 <span class="faint">E</span></button></div>
          <div class="hand" aria-label="当前手牌">${hand.length ? hand.map((card, index) => cardHtml(card, { action: 'play', disabled: battle.energy < L.cardValues(card).cost || L.cardValues(card).unplayable, hotkey: index < 9 ? index + 1 : '' })).join('') : '<div class="empty-hand">手牌已空，结束回合让敌方行动。</div>'}</div>
        </section>
      </div>
      <aside class="panel log-panel"><h3>战斗记录</h3><ol class="battle-log">${battle.log.slice().reverse().map((line, index) => `<li class="${index === 0 ? 'latest' : ''}">${esc(line)}</li>`).join('')}</ol></aside>
    </div>`
  }

  function renderReward() {
    const reward = state.reward
    const enemy = state.lastResult && state.lastResult.enemyId ? L.enemyById(state.lastResult.enemyId) : null
    const relicStage = reward.stage === 'relic'
    return `<section class="panel">
      <div class="section-heading"><div><div class="eyebrow">${reward.source === 'treasure' ? 'DISCOVERY' : 'VICTORY'}</div><h1>${reward.source === 'treasure' ? '遗藏已开启' : relicStage ? '选择一件遗物' : '战斗胜利'}</h1><p>${reward.source === 'treasure' ? '火光落在无人认领的旧物上。' : enemy ? '击败了 ' + esc(enemy.name) + '。' : '继续向前。'}</p></div></div>
      <div class="reward-summary"><span class="reward-chip">金币 <b>+${reward.gold}</b></span>${reward.relicHeal ? `<span class="reward-chip">余烬心恢复 <b>+${reward.relicHeal}</b></span>` : ''}${reward.source === 'boss' ? '<span class="reward-chip">首领奖励：最大生命 <b>+4</b>，恢复 <b>12</b></span>' : ''}<span class="reward-chip">当前生命 <b>${state.hp} / ${state.maxHp}</b></span></div>
      ${relicStage ? `<div class="relic-grid">${reward.relics.map((id, index) => relicHtml(id, { action: 'reward-relic', index })).join('')}</div><div class="reward-footer"><span class="muted small">遗物会在本次旅途中持续生效。</span><button class="secondary" data-act="skip-relic">放弃，换取 20 金币</button></div>` : `<div class="reward-cards">${reward.cards.map((id, index) => cardHtml({ uid: 'reward-' + id, id, upgraded: false }, { action: 'reward-card', index })).join('')}</div><div class="reward-footer"><span class="muted small">加牌会提高某种战法出现的稳定性，也会让牌组更臃肿。</span><button class="secondary" data-act="skip-card">跳过，获得 12 金币</button></div>`}
    </section>`
  }

  function renderRest() {
    const heal = Math.round(state.maxHp * 0.3) + (state.relics.indexOf('warmStone') >= 0 ? 10 : 0)
    if (restUpgrade) {
      return `<section class="panel"><div class="section-heading"><div><div class="eyebrow">FORGE</div><h1>选择一张牌升级</h1><p>升级在本次旅途中永久保留；每张牌只能升级一次。</p></div></div><div class="deck-grid">${state.deck.map((card) => cardHtml(card, { action: 'rest-upgrade', disabled: card.upgraded || card.id === 'doubt' })).join('')}</div><div class="reward-footer"><span></span><button class="secondary" data-act="rest-cancel">返回休整选项</button></div></section>`
    }
    return `<section class="panel"><div class="section-heading"><div><div class="eyebrow">A MOMENT OF WARMTH</div><h1>火边休整</h1><p>只能选择一项。恢复能保住这次旅途，升级与成长则投资后面的战斗。</p></div></div>
      <div class="rest-options"><div class="rest-option"><h3>歇息</h3><p>恢复 ${heal} 点生命，不超过上限。</p><button class="primary wide" data-act="rest-heal" ${state.hp >= state.maxHp ? 'disabled' : ''}>恢复生命</button></div>
      <div class="rest-option"><h3>锻造</h3><p>从牌组中选择一张未升级的牌进行强化。</p><button class="secondary wide" data-act="rest-mode">选择升级</button></div>
      <div class="rest-option"><h3>守火冥想</h3><p>最大生命 +4，并恢复 4 点生命。</p><button class="secondary wide" data-act="rest-max">增强生命</button></div></div>
    </section>`
  }

  function renderEvent() {
    const event = L.eventById(state.eventId)
    return `<section class="panel"><div class="event-hero"><div class="event-mark">${esc(event.mark)}</div><div class="eyebrow">AN ENCOUNTER</div><h1>${esc(event.name)}</h1><p>${esc(event.text)}</p></div>
      <div class="choice-list">${event.options.map((option, index) => {
        const noGold = option.effects.gold < 0 && state.gold < -option.effects.gold
        const noHp = option.effects.maxHp < 0 && state.maxHp + option.effects.maxHp < 20
        return `<button class="choice-button" data-act="event-choice" data-index="${index}"${noGold || noHp ? ' disabled' : ''}><span class="choice-index">0${index + 1}</span><span class="choice-text"><b>${esc(option.label)}</b><small>${esc(option.desc)}${noGold ? '（金币不足）' : noHp ? '（最大生命不足）' : ''}</small></span><span class="choice-arrow">→</span></button>`
      }).join('')}</div>
    </section>`
  }

  function renderShop() {
    const shop = state.shop
    const removeCost = L.shopPrice(state, 60 + state.stats.removals * 25)
    return `<section class="panel"><div class="section-heading"><div><div class="eyebrow">THE LAST MERCHANT</div><h1>余烬商店</h1><p>商品只在本节点出售。精简基础牌通常比无节制加牌更有价值。</p></div><span class="run-stat gold"><small>持有金币</small><b>${state.gold}</b></span></div>
      <div class="shop-section"><h3>卡牌货架</h3><div class="shop-cards">${shop.cards.map((item, index) => `<div class="shop-item">${cardHtml({ uid: 'shop-' + index, id: item.id, upgraded: false })}<button class="shop-buy" data-act="buy-card" data-index="${index}"${item.sold || state.gold < item.cost ? ' disabled' : ''}>${item.sold ? '已售出' : item.cost + ' 金币'}</button></div>`).join('')}</div></div>
      <div class="shop-section"><h3>遗物货架</h3><div class="shop-relics">${shop.relics.map((item, index) => `<div>${relicHtml(item.id)}<button class="shop-buy" data-act="buy-relic" data-index="${index}"${item.sold || state.gold < item.cost ? ' disabled' : ''}>${item.sold ? '已售出' : item.cost + ' 金币'}</button></div>`).join('')}</div></div>
      <div class="remove-panel"><p><b>精简牌组</b><br>移除一张牌。每次旅途的价格递增，本店只能使用一次。</p><button class="secondary" data-act="remove-open"${shop.removeSold || state.gold < removeCost || state.deck.length <= 5 ? ' disabled' : ''}>${shop.removeSold ? '已使用' : '移除卡牌 · ' + removeCost + ' 金币'}</button><button class="primary" data-act="leave-shop">离开商店</button></div>
    </section>`
  }

  function renderEnd() {
    const won = state.screen === 'victory'
    const floor = Math.min(21, state.act * 7 + state.row)
    return `<section class="panel end-panel ${won ? '' : 'defeat'}"><div class="end-mark">${won ? '明' : '熄'}</div><div class="eyebrow">${won ? 'DAWN' : 'THE FIRE FADES'}</div><h1>${won ? '你把火带到了天明' : '旅途止步于此'}</h1><p>${won ? '长夜退去，牌组里每一道磨损都成了你来过的证据。下一档深烬难度已经记录。' : '这不是清零：图鉴、道标与难度解锁都会保留。换一种构筑，再走一次。'}</p>
      <div class="run-summary"><div><b>${floor} / 21</b><small>脚步</small></div><div><b>${state.stats.kills}</b><small>击败敌人</small></div><div><b>${state.stats.turns}</b><small>战斗回合</small></div><div><b>${state.deck.length}</b><small>最终牌组</small></div></div>
      <p class="small">道标：${esc(L.kitById(state.kitId).name)} · 难度：${esc(D.DIFFICULTIES[state.difficulty].name)} · 种子：${esc(state.seedText)}</p>
      <div class="button-row"><button class="primary" data-act="restart">再以这道标出发</button><button class="secondary" data-act="new-run">更换道标</button><button class="secondary" data-act="deck">查看最终牌组</button></div>
    </section>`
  }

  function render() {
    renderRunbar()
    if (!state) app.innerHTML = renderStart()
    else if (state.screen === 'route') app.innerHTML = renderRoute()
    else if (state.screen === 'battle') app.innerHTML = renderBattle()
    else if (state.screen === 'reward') app.innerHTML = renderReward()
    else if (state.screen === 'rest') app.innerHTML = renderRest()
    else if (state.screen === 'event') app.innerHTML = renderEvent()
    else if (state.screen === 'shop') app.innerHTML = renderShop()
    else if (state.screen === 'gameover' || state.screen === 'victory') app.innerHTML = renderEnd()
    else app.innerHTML = '<section class="panel"><h1>存档无法识别</h1><button class="primary" data-act="new-run">开始新旅途</button></section>'
    const screen = state ? state.screen : 'start'
    if (lastScreen && screen !== lastScreen) window.scrollTo(0, 0)
    lastScreen = screen
  }

  function modalHeading(title) {
    return `<div class="modal-heading"><h2 id="modalTitle">${esc(title)}</h2><button class="close-button" data-act="close-modal" aria-label="关闭">×</button></div>`
  }

  function deckGrid(action) {
    return `<div class="deck-grid">${state.deck.map((card) => cardHtml(card, action ? { action } : {})).join('')}</div>`
  }

  function codexHtml() {
    if (codexTab === 'cards') {
      return `<div class="codex-grid">${D.CARDS.map((card) => {
        const found = meta.codex.cards.indexOf(card.id) >= 0
        const info = L.cardInfo({ uid: 'codex-' + card.id, id: card.id, upgraded: false })
        return `<div class="codex-entry ${found ? '' : 'locked'}"><h3>${found ? esc(card.name) : '尚未发现'} <span class="faint small">${found ? card.cost + ' 费 · ' + rarityName(card.rarity) : ''}</span></h3><p>${found ? esc(info.desc) : '在旅途中取得后加入图鉴。'}</p></div>`
      }).join('')}</div>`
    }
    if (codexTab === 'relics') {
      return `<div class="codex-grid">${D.RELICS.map((relic) => {
        const found = meta.codex.relics.indexOf(relic.id) >= 0
        return `<div class="codex-entry ${found ? '' : 'locked'}"><h3>${found ? esc(relic.mark + ' · ' + relic.name) : '尚未发现'}</h3><p>${found ? esc(relic.desc) : '在战斗、事件或商店中取得后加入图鉴。'}</p></div>`
      }).join('')}</div>`
    }
    return `<div class="codex-grid">${D.ENEMIES.map((enemy) => {
      const found = meta.codex.enemies.indexOf(enemy.id) >= 0
      return `<div class="codex-entry ${found ? '' : 'locked'}"><h3>${found ? esc(enemy.mark + ' · ' + enemy.name) : '尚未遭遇'}</h3><p>${found ? esc(D.ACTS[enemy.act].short + ' · ' + D.NODE_TYPES[enemy.kind].name + ' · 基础生命 ' + enemy.hp + ' · ' + enemy.phases.length + ' 个阶段') : '继续向长夜深处前进。'}</p></div>`
    }).join('')}</div>`
  }

  function renderModal() {
    if (!overlay) {
      modal.hidden = true
      return
    }
    if (overlay === 'help') {
      modalContent.innerHTML = modalHeading('旅途规则') + `<div class="help-grid">
        <div class="help-section"><h3>看清意图</h3><p>敌人头顶会显示下一步行动和实际伤害。攻击前会先计算双方的力量、虚弱与易伤；多段攻击会逐段消耗格挡。</p></div>
        <div class="help-section"><h3>能量与抽牌</h3><p>每回合抽 5 张牌并获得 3 点能量。未打出的手牌进入弃牌堆；抽牌堆空后会自动洗回弃牌。手牌上限为 10 张。</p></div>
        <div class="help-section"><h3>格挡与生命</h3><p>格挡抵挡攻击，双方每回合开始清空旧格挡。生命在整次旅途中保留，休整、事件和少数卡牌可以恢复。</p></div>
        <div class="help-section"><h3>状态</h3><p>力量增加每段攻击；虚弱使攻击降低 25%；易伤使受到的攻击增加 50%；灼烧绕过格挡并逐回合减少；荆棘反弹攻击。</p></div>
        <div class="help-section"><h3>构筑取舍</h3><p>战斗后可以跳过加牌。牌组越大，关键牌越难抽到。休整能升级牌，商店能删牌，精英与首领提供遗物。</p></div>
        <div class="help-section"><h3>保存与快捷键</h3><p>每次操作后自动存档，刷新或关闭页面不会丢失旅途。数字键 1–9 打出手牌，E 结束回合，Esc 关闭弹窗。</p></div>
      </div>`
    } else if (overlay === 'deck') {
      modalContent.innerHTML = modalHeading('当前牌组 · ' + state.deck.length + ' 张') + deckGrid()
    } else if (overlay === 'relics') {
      modalContent.innerHTML = modalHeading('持有遗物 · ' + state.relics.length + ' 件') + `<div class="relic-grid">${state.relics.map((id) => relicHtml(id)).join('')}</div>`
    } else if (overlay === 'codex') {
      modalContent.innerHTML = modalHeading('旅途图鉴') + `<div class="modal-tabs"><button data-act="codex-tab" data-tab="cards" class="${codexTab === 'cards' ? 'on' : ''}">卡牌 ${meta.codex.cards.length}/${D.CARDS.length}</button><button data-act="codex-tab" data-tab="relics" class="${codexTab === 'relics' ? 'on' : ''}">遗物 ${meta.codex.relics.length}/${D.RELICS.length}</button><button data-act="codex-tab" data-tab="enemies" class="${codexTab === 'enemies' ? 'on' : ''}">敌人 ${meta.codex.enemies.length}/${D.ENEMIES.length}</button></div>` + codexHtml()
    } else if (overlay === 'pile-draw' || overlay === 'pile-discard') {
      const draw = overlay === 'pile-draw'
      const uids = draw ? state.battle.drawPile : state.battle.discard
      const cards = uids.map((uid) => state.deck.find((card) => card.uid === uid)).filter(Boolean).sort((a, b) => L.cardById(a.id).name.localeCompare(L.cardById(b.id).name, 'zh-CN'))
      modalContent.innerHTML = modalHeading((draw ? '抽牌堆' : '弃牌堆') + ' · ' + cards.length + ' 张') + (draw ? '<p class="muted small">为避免泄露顺序，这里按牌名排序显示。</p>' : '') + `<div class="deck-grid">${cards.map((card) => cardHtml(card)).join('') || '<p class="muted">这里现在是空的。</p>'}</div>`
    } else if (overlay === 'remove') {
      const cost = L.shopPrice(state, 60 + state.stats.removals * 25)
      modalContent.innerHTML = modalHeading('移除一张牌 · ' + cost + ' 金币') + '<p class="muted small">移除后无法撤销。精简基础攻击或防御，让关键牌更常出现。</p>' + deckGrid('shop-remove')
    }
    modal.hidden = false
    const close = modal.querySelector('.close-button')
    if (close) close.focus()
  }

  function openModal(name) {
    if ((name === 'deck' || name === 'relics' || name === 'remove' || name.indexOf('pile-') === 0) && !state) return
    lastFocused = document.activeElement
    overlay = name
    renderModal()
  }

  function closeModal() {
    overlay = null
    modal.hidden = true
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus()
  }

  function goHome() {
    if (state && state.screen !== 'gameover' && state.screen !== 'victory') {
      if (!window.confirm('结束当前旅途并返回起点？当前战斗进度会被记为一次未完成旅途。')) return
      state.screen = 'gameover'
      meta = L.recordMeta(meta, state)
    }
    state = null
    restUpgrade = false
    closeModal()
    saveAll()
    render()
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]')
    if (!button || button.disabled) return
    const action = button.dataset.act
    if (action === 'help') openModal('help')
    else if (action === 'codex') openModal('codex')
    else if (action === 'deck') openModal('deck')
    else if (action === 'relics') openModal('relics')
    else if (action === 'close-modal') closeModal()
    else if (action === 'home' || action === 'new-run') goHome()
    else if (action === 'select-kit') { selectedKit = button.dataset.kit; render() }
    else if (action === 'start') {
      const difficulty = Number(document.getElementById('difficulty').value)
      const seed = document.getElementById('seed').value.trim()
      selectedDifficulty = difficulty
      state = L.newRun(selectedKit, difficulty, seed)
      afterAction({ ok: true })
    } else if (action === 'restart') {
      state = L.newRun(state.kitId, state.difficulty, Date.now())
      afterAction({ ok: true })
    } else if (action === 'enter-node') afterAction(L.enterNode(state, button.dataset.node))
    else if (action === 'play') afterAction(L.playCard(state, button.dataset.uid))
    else if (action === 'end-turn') afterAction(L.endTurn(state))
    else if (action === 'reward-card') afterAction(L.chooseRewardCard(state, Number(button.dataset.index)))
    else if (action === 'skip-card') afterAction(L.chooseRewardCard(state, null))
    else if (action === 'reward-relic') afterAction(L.chooseRewardRelic(state, Number(button.dataset.index)))
    else if (action === 'skip-relic') afterAction(L.chooseRewardRelic(state, null))
    else if (action === 'rest-mode') { restUpgrade = true; render() }
    else if (action === 'rest-cancel') { restUpgrade = false; render() }
    else if (action === 'rest-heal') { restUpgrade = false; afterAction(L.rest(state, 'heal')) }
    else if (action === 'rest-max') { restUpgrade = false; afterAction(L.rest(state, 'maxHp')) }
    else if (action === 'rest-upgrade') { restUpgrade = false; afterAction(L.rest(state, 'upgrade', button.dataset.uid)) }
    else if (action === 'event-choice') afterAction(L.eventChoice(state, Number(button.dataset.index)))
    else if (action === 'buy-card') afterAction(L.buyShopCard(state, Number(button.dataset.index)))
    else if (action === 'buy-relic') afterAction(L.buyShopRelic(state, Number(button.dataset.index)))
    else if (action === 'remove-open') openModal('remove')
    else if (action === 'shop-remove') { closeModal(); afterAction(L.shopRemove(state, button.dataset.uid)) }
    else if (action === 'leave-shop') afterAction(L.leaveShop(state))
    else if (action === 'pile-draw' || action === 'pile-discard') openModal(action)
    else if (action === 'codex-tab') { codexTab = button.dataset.tab; renderModal() }
    else if (action === 'reset-meta') {
      if (window.confirm('清除全部进度？这会删除当前旅途、图鉴、道标和难度解锁，且无法撤销。')) {
        state = null
        meta = L.newMeta()
        selectedKit = 'pilgrim'
        selectedDifficulty = 0
        closeModal()
        saveAll()
        render()
        toast('全部本地进度已清除')
      }
    }
  })

  document.addEventListener('change', (event) => {
    if (event.target.id === 'difficulty') selectedDifficulty = Number(event.target.value)
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay) {
      closeModal()
      return
    }
    if (overlay || !state || state.screen !== 'battle' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return
    if (event.key.toLowerCase() === 'e') {
      event.preventDefault()
      afterAction(L.endTurn(state))
      return
    }
    const index = Number(event.key) - 1
    if (index >= 0 && index < 9) {
      const uid = state.battle.hand[index]
      if (uid) {
        event.preventDefault()
        afterAction(L.playCard(state, uid))
      }
    }
  })

  window.addEventListener('beforeunload', saveAll)
  if (state) meta = L.recordMeta(meta, state)
  saveAll()
  render()
})()
