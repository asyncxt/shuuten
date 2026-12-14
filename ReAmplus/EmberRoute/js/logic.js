;(function (root) {
  'use strict'

  const D = root.EmberData
  const CARD = Object.fromEntries(D.CARDS.map((x) => [x.id, x]))
  const RELIC = Object.fromEntries(D.RELICS.map((x) => [x.id, x]))
  const ENEMY = Object.fromEntries(D.ENEMIES.map((x) => [x.id, x]))
  const EVENT = Object.fromEntries(D.EVENTS.map((x) => [x.id, x]))
  const KIT = Object.fromEntries(D.KITS.map((x) => [x.id, x]))

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
  const hasRelic = (state, id) => state.relics.indexOf(id) >= 0
  const ok = (message) => ({ ok: true, msg: message || '' })
  const fail = (message) => ({ ok: false, msg: message })

  function hashSeed(value) {
    const text = String(value == null ? '' : value)
    let hash = 2166136261
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    return hash >>> 0 || 1
  }

  function random(state) {
    let x = state.rng >>> 0 || 1
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    state.rng = x >>> 0
    return state.rng / 4294967296
  }

  function pick(state, list) {
    return list[Math.floor(random(state) * list.length)]
  }

  function shuffle(state, list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random(state) * (i + 1))
      const tmp = list[i]
      list[i] = list[j]
      list[j] = tmp
    }
    return list
  }

  function makeCard(state, id, upgraded) {
    return { uid: 'c' + state.nextUid++, id, upgraded: !!upgraded }
  }

  function cardValues(instance) {
    const card = CARD[instance.id]
    return Object.assign({}, card, instance.upgraded ? card.up || {} : {})
  }

  function cardInfo(instance) {
    const base = CARD[instance.id]
    const values = cardValues(instance)
    return {
      uid: instance.uid,
      id: instance.id,
      name: base.name + (instance.upgraded && base.rarity !== 'curse' ? '+' : ''),
      type: base.type,
      rarity: base.rarity,
      cost: values.cost,
      unplayable: !!values.unplayable,
      desc: base.text.replace(/\{(\w+)\}/g, (_, key) => values[key] == null ? '0' : values[key]),
      values
    }
  }

  function newMeta() {
    return {
      version: 1,
      runs: 0,
      wins: 0,
      bestFloor: 0,
      bestTurns: 0,
      maxDifficulty: 0,
      unlockedKits: ['pilgrim'],
      bosses: [],
      codex: { cards: ['strike', 'guard', 'kindle'], relics: ['emberHeart'], enemies: [] },
      lastRun: null
    }
  }

  function addRelic(state, id) {
    if (!RELIC[id] || hasRelic(state, id)) return false
    state.relics.push(id)
    if (id === 'glassFeather') {
      state.maxHp = Math.max(20, state.maxHp - 8)
      state.hp = Math.min(state.hp, state.maxHp)
    }
    if (id === 'goldenSeed') {
      state.maxHp += 8
      state.hp = Math.min(state.maxHp, state.hp + 8)
    }
    return true
  }

  function generateActMap(state, act) {
    const data = D.ACTS[act]
    const rows = [
      ['battle'],
      ['battle', 'event'],
      ['battle', 'event', 'shop'],
      ['rest', 'treasure'],
      ['elite', 'battle'],
      ['rest', 'shop'],
      ['boss']
    ]
    return rows.map((types, row) => types.map((type, column) => {
      const node = { id: act + ':' + row + ':' + column, type, act, row, column }
      if (type === 'battle') node.enemyId = pick(state, data.normals)
      if (type === 'elite') node.enemyId = data.elite
      if (type === 'boss') node.enemyId = data.boss
      if (type === 'event') {
        const available = D.EVENTS.filter((event) => state.seenEvents.indexOf(event.id) < 0)
        const event = available.length ? pick(state, available) : pick(state, D.EVENTS)
        node.eventId = event.id
        state.seenEvents.push(event.id)
      }
      return node
    }))
  }

  function newRun(kitId, difficulty, seed) {
    const kit = KIT[kitId] || D.KITS[0]
    const level = clamp(Number(difficulty) || 0, 0, D.DIFFICULTIES.length - 1)
    const seedValue = seed == null || seed === '' ? Date.now() : seed
    const state = {
      version: 1,
      screen: 'route',
      kitId: kit.id,
      difficulty: level,
      seedText: String(seedValue),
      rng: hashSeed(seedValue),
      nextUid: 1,
      act: 0,
      row: 0,
      hp: kit.maxHp,
      maxHp: kit.maxHp,
      gold: 85,
      deck: [],
      relics: [],
      seenEvents: [],
      map: null,
      currentNode: null,
      battle: null,
      reward: null,
      shop: null,
      eventId: null,
      lastResult: null,
      metaRecorded: false,
      stats: { kills: 0, elites: 0, bosses: [], turns: 0, cardsPlayed: 0, damage: 0, removals: 0, encountered: [], startedAt: Date.now() }
    }
    for (const id of kit.deck) state.deck.push(makeCard(state, id))
    addRelic(state, kit.relic)
    state.map = generateActMap(state, 0)
    return state
  }

  function getRouteOptions(state) {
    return state.screen === 'route' && state.map[state.row] ? state.map[state.row] : []
  }

  function rollCardId(state, band) {
    let rarity
    const roll = random(state) * 100
    if (band === 'common') rarity = 'common'
    else if (band === 'uncommon') rarity = 'uncommon'
    else if (band === 'rare') rarity = 'rare'
    else if (band === 'elite') rarity = roll < 30 ? 'common' : roll < 75 ? 'uncommon' : 'rare'
    else if (band === 'boss') rarity = roll < 60 ? 'uncommon' : 'rare'
    else if (band === 'noncommon') rarity = roll < 75 ? 'uncommon' : 'rare'
    else rarity = roll < 58 ? 'common' : roll < 88 ? 'uncommon' : 'rare'
    return pick(state, D.CARDS.filter((card) => card.rarity === rarity)).id
  }

  function rollCards(state, count, band) {
    const ids = []
    let guard = 0
    while (ids.length < count && guard++ < 100) {
      const id = rollCardId(state, band)
      if (ids.indexOf(id) < 0) ids.push(id)
    }
    return ids
  }

  function rollRelics(state, count) {
    const pool = D.RELICS.map((relic) => relic.id).filter((id) => !hasRelic(state, id))
    const result = []
    while (result.length < count && pool.length) {
      const index = Math.floor(random(state) * pool.length)
      result.push(pool.splice(index, 1)[0])
    }
    return result
  }

  function battleLog(state, text) {
    state.battle.log.push(text)
    if (state.battle.log.length > 40) state.battle.log.splice(0, state.battle.log.length - 40)
  }

  function updateEnemyPhase(state) {
    const battle = state.battle
    const enemy = ENEMY[battle.enemyId]
    let phase = 0
    for (let i = 0; i < enemy.phases.length; i++) {
      if (battle.enemyHp <= battle.enemyMaxHp * enemy.phases[i].at) phase = i
    }
    if (phase !== battle.phase) {
      battle.phase = phase
      battle.moveCursor = 0
      if (phase > 0) battleLog(state, enemy.name + ' 改变了姿态，行动模式发生变化。')
    }
  }

  function chooseIntent(state) {
    const battle = state.battle
    const enemy = ENEMY[battle.enemyId]
    const pattern = enemy.phases[battle.phase].pattern
    battle.intent = pattern[battle.moveCursor % pattern.length]
  }

  function intentInfo(state) {
    if (!state.battle) return null
    const battle = state.battle
    const enemy = ENEMY[battle.enemyId]
    const move = enemy.moves[battle.intent]
    const parts = []
    if (move.damage) {
      let damage = move.damage + battle.enemyStrength + D.DIFFICULTIES[state.difficulty].damageBonus
      if (battle.enemyWeak > 0) damage = Math.floor(damage * 0.75)
      if (battle.playerVulnerable > 0) damage = Math.floor(damage * 1.5)
      damage = Math.max(0, damage)
      parts.push('攻击 ' + damage + (move.hits > 1 ? ' × ' + move.hits : ''))
    }
    if (move.block) parts.push('格挡 +' + move.block)
    if (move.strength) parts.push('力量 +' + move.strength)
    if (move.weak) parts.push('虚弱 ' + move.weak)
    if (move.vulnerable) parts.push('易伤 ' + move.vulnerable)
    if (move.burn) parts.push('灼烧 ' + move.burn)
    if (move.heal) parts.push('恢复 ' + move.heal)
    return { name: move.name, desc: parts.join(' · ') || '未知行动', attacking: !!move.damage, damage: move.damage || 0, hits: move.hits || 1 }
  }

  function drawCards(state, amount) {
    const battle = state.battle
    for (let i = 0; i < amount; i++) {
      if (battle.hand.length >= 10) break
      if (!battle.drawPile.length) {
        if (!battle.discard.length) break
        battle.drawPile = shuffle(state, battle.discard.splice(0))
      }
      battle.hand.push(battle.drawPile.pop())
    }
  }

  function beginPlayerTurn(state, initial) {
    const battle = state.battle
    if (!initial) {
      battle.turn += 1
      battle.playerBlock = 0
      battle.enemyBlock = 0
    }
    battle.attacksThisTurn = 0
    battle.energy = 3 + (hasRelic(state, 'glassFeather') ? 1 : 0)
    if (hasRelic(state, 'hourglass') && battle.turn % 4 === 0) battle.energy += 1
    if (initial && hasRelic(state, 'bloodChalice')) battle.energy += 1
    battle.playerBlock += battle.blockPerTurn
    updateEnemyPhase(state)
    chooseIntent(state)
    drawCards(state, 5 + battle.drawPerTurn)
    battleLog(state, '第 ' + battle.turn + ' 回合：你获得 ' + battle.energy + ' 点能量。')
  }

  function damagePlayer(state, amount, useBlock) {
    const battle = state.battle
    let remaining = Math.max(0, Math.floor(amount))
    let blocked = 0
    if (useBlock) {
      blocked = Math.min(battle.playerBlock, remaining)
      battle.playerBlock -= blocked
      remaining -= blocked
    }
    state.hp -= remaining
    if (state.hp <= 0 && hasRelic(state, 'phoenixAsh') && !battle.phoenixUsed) {
      battle.phoenixUsed = true
      state.hp = Math.max(1, Math.ceil(state.maxHp * 0.2))
      battleLog(state, '凤凰灰亮起，你免于致命伤并恢复至 ' + state.hp + ' 点生命。')
    }
    state.hp = Math.min(state.hp, state.maxHp)
    return { damage: remaining, blocked }
  }

  function attackEnemy(state, base) {
    const battle = state.battle
    let damage = Math.max(0, base + battle.playerStrength)
    if (battle.playerWeak > 0) damage = Math.floor(damage * 0.75)
    if (battle.enemyVulnerable > 0) damage = Math.floor(damage * 1.5)
    damage = Math.max(0, damage)
    const blocked = Math.min(battle.enemyBlock, damage)
    battle.enemyBlock -= blocked
    const dealt = damage - blocked
    battle.enemyHp -= dealt
    state.stats.damage += dealt
    return { dealt, blocked, raw: damage }
  }

  function createReward(state, kind) {
    let gold
    if (kind === 'boss') gold = 55 + Math.floor(random(state) * 16)
    else if (kind === 'elite') gold = 38 + Math.floor(random(state) * 13)
    else gold = 16 + Math.floor(random(state) * 9)
    if (hasRelic(state, 'coinPurse')) gold = Math.round(gold * 1.25)
    state.gold += gold

    let relicHeal = 0
    if (hasRelic(state, 'emberHeart')) {
      const before = state.hp
      state.hp = Math.min(state.maxHp, state.hp + 5)
      relicHeal = state.hp - before
    }
    if (kind === 'boss') {
      state.maxHp += 4
      state.hp = Math.min(state.maxHp, state.hp + 12)
    }

    state.reward = {
      source: kind,
      gold,
      relicHeal,
      cards: rollCards(state, 3 + (hasRelic(state, 'lantern') ? 1 : 0), kind),
      relics: kind === 'boss' ? rollRelics(state, 3) : kind === 'elite' ? rollRelics(state, 1) : [],
      stage: 'card'
    }
    state.screen = 'reward'
  }

  function finishVictory(state) {
    if (state.screen !== 'battle') return
    const battle = state.battle
    const node = state.currentNode
    battle.enemyHp = Math.max(0, battle.enemyHp)
    state.stats.kills += 1
    if (node.type === 'elite') state.stats.elites += 1
    if (node.type === 'boss' && state.stats.bosses.indexOf(battle.enemyId) < 0) state.stats.bosses.push(battle.enemyId)
    state.lastResult = { won: true, enemyId: battle.enemyId, turns: battle.turn, hp: state.hp }
    state.stats.turns = Math.max(state.stats.turns, battle.turn)
    battleLog(state, ENEMY[battle.enemyId].name + ' 被击败。')
    createReward(state, node.type)
  }

  function finishLoss(state) {
    if (state.screen !== 'battle') return
    state.hp = 0
    state.battle.over = true
    state.lastResult = { won: false, enemyId: state.battle.enemyId, turns: state.battle.turn }
    state.stats.turns = Math.max(state.stats.turns, state.battle.turn)
    state.screen = 'gameover'
  }

  function startBattle(state) {
    const node = state.currentNode
    const enemy = ENEMY[node.enemyId]
    const difficulty = D.DIFFICULTIES[state.difficulty]
    const maxHp = Math.round(enemy.hp * difficulty.hpScale)
    state.battle = {
      enemyId: enemy.id,
      enemyHp: maxHp,
      enemyMaxHp: maxHp,
      enemyBlock: 0,
      enemyStrength: 0,
      enemyWeak: hasRelic(state, 'frostKnot') ? 1 : 0,
      enemyVulnerable: 0,
      enemyBurn: 0,
      phase: 0,
      moveCursor: 0,
      intent: null,
      turn: 1,
      energy: 3,
      playerBlock: 0,
      playerStrength: 0,
      playerWeak: 0,
      playerVulnerable: 0,
      playerBurn: 0,
      playerThorns: hasRelic(state, 'dragonScale') ? 2 : 0,
      drawPerTurn: 0,
      blockPerTurn: 0,
      drawPile: shuffle(state, state.deck.map((card) => card.uid)),
      hand: [],
      discard: [],
      exhaust: [],
      cardsPlayed: 0,
      attacksThisTurn: 0,
      attacksThisCombat: 0,
      previousCardType: null,
      phoenixUsed: false,
      over: false,
      log: []
    }
    state.screen = 'battle'
    if (state.stats.encountered.indexOf(enemy.id) < 0) state.stats.encountered.push(enemy.id)
    beginPlayerTurn(state, true)
    if (hasRelic(state, 'ironSeal')) state.battle.playerBlock += 7
    if (hasRelic(state, 'bloodChalice')) damagePlayer(state, 3, false)
    battleLog(state, '遭遇 ' + enemy.name + '。敌方意图始终可见。')
  }

  function enterNode(state, nodeId) {
    if (state.screen !== 'route') return fail('现在不能选择路线')
    const node = getRouteOptions(state).find((item) => item.id === nodeId)
    if (!node) return fail('这条路线不存在')
    state.currentNode = node
    state.lastResult = null
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      startBattle(state)
    } else if (node.type === 'event') {
      state.eventId = node.eventId
      state.screen = 'event'
    } else if (node.type === 'rest') {
      state.screen = 'rest'
    } else if (node.type === 'shop') {
      const cards = ['common', 'common', 'uncommon', 'uncommon', 'rare'].map((rarity) => ({
        id: rollCardId(state, rarity),
        rarity,
        cost: shopPrice(state, rarity === 'common' ? 48 : rarity === 'uncommon' ? 76 : 118),
        sold: false
      }))
      const relics = rollRelics(state, 2).map((id) => ({
        id,
        cost: shopPrice(state, RELIC[id].rarity === 'rare' ? 190 : 150),
        sold: false
      }))
      state.shop = { cards, relics, removeSold: false }
      state.screen = 'shop'
    } else if (node.type === 'treasure') {
      const gold = 25 + Math.floor(random(state) * 16)
      state.gold += gold
      state.reward = { source: 'treasure', gold, relicHeal: 0, cards: [], relics: rollRelics(state, 3), stage: 'relic' }
      state.screen = 'reward'
    }
    return ok()
  }

  function playCard(state, uid) {
    if (state.screen !== 'battle') return fail('现在不在战斗中')
    const battle = state.battle
    const handIndex = battle.hand.indexOf(uid)
    if (handIndex < 0) return fail('这张牌不在手牌中')
    const instance = state.deck.find((card) => card.uid === uid)
    if (!instance) return fail('找不到这张牌')
    const values = cardValues(instance)
    if (values.unplayable) return fail('迟疑无法打出')
    if (battle.energy < values.cost) return fail('能量不足')

    battle.hand.splice(handIndex, 1)
    battle.energy -= values.cost
    battle.cardsPlayed += 1
    state.stats.cardsPlayed += 1
    battleLog(state, '你打出「' + CARD[instance.id].name + (instance.upgraded ? '+' : '') + '」。')

    if (values.selfDamage) {
      const result = damagePlayer(state, values.selfDamage, false)
      battleLog(state, '仪式使你失去 ' + result.damage + ' 点生命。')
    }
    if (state.hp <= 0) {
      finishLoss(state)
      return ok()
    }

    if (values.energy) battle.energy += values.energy
    if (values.block) battle.playerBlock += values.block
    if (values.heal) state.hp = Math.min(state.maxHp, state.hp + values.heal)

    let totalDamage = 0
    let totalBlocked = 0
    if (values.damage) {
      const wasFullHealth = battle.enemyHp === battle.enemyMaxHp
      for (let i = 0; i < (values.hits || 1); i++) {
        let base = values.damage
        if (values.executeBonus && battle.enemyHp <= battle.enemyMaxHp / 2) base += values.executeBonus
        if (values.skillBonus && battle.previousCardType === 'skill') base += values.skillBonus
        if (hasRelic(state, 'whetstone') && battle.attacksThisCombat === 0) base += 4
        if (hasRelic(state, 'hunterMark') && battle.enemyHp === battle.enemyMaxHp) base += 4
        if (hasRelic(state, 'pocketKnife') && values.cost === 0) base += 1
        if (hasRelic(state, 'heavyDie') && values.cost >= 2) base += 2
        if (hasRelic(state, 'lastEmber') && state.hp < state.maxHp * 0.3) base += 3
        const result = attackEnemy(state, base)
        totalDamage += result.dealt
        totalBlocked += result.blocked
        if (battle.enemyHp <= 0) break
      }
      battle.attacksThisTurn += 1
      battle.attacksThisCombat += 1
      battleLog(state, '造成 ' + totalDamage + ' 点伤害' + (totalBlocked ? '，另被格挡 ' + totalBlocked + ' 点' : '') + (wasFullHealth && hasRelic(state, 'hunterMark') ? '。猎人刻痕生效' : '') + '。')
    }

    if (values.burn) battle.enemyBurn += values.burn
    if (values.weak) battle.enemyWeak += values.weak
    if (values.vulnerable) battle.enemyVulnerable += values.vulnerable
    if (values.strength) battle.playerStrength += values.strength
    if (values.thorns) battle.playerThorns += values.thorns
    if (values.drawPerTurn) battle.drawPerTurn += values.drawPerTurn
    if (values.blockPerTurn) battle.blockPerTurn += values.blockPerTurn
    if (values.draw) drawCards(state, values.draw)

    if (hasRelic(state, 'redThread') && battle.cardsPlayed % 3 === 0) {
      battle.playerBlock += 3
      battleLog(state, '三结绳使你获得 3 点格挡。')
    }

    if (values.exhaust || values.type === 'power') battle.exhaust.push(uid)
    else battle.discard.push(uid)
    battle.previousCardType = values.type

    if (battle.enemyHp <= 0) finishVictory(state)
    return ok()
  }

  function applyEnemyMove(state) {
    const battle = state.battle
    const enemy = ENEMY[battle.enemyId]
    const move = enemy.moves[battle.intent]
    let totalDamage = 0
    let totalBlocked = 0
    battleLog(state, enemy.name + ' 使用「' + move.name + '」。')

    if (move.damage) {
      for (let i = 0; i < (move.hits || 1); i++) {
        let damage = move.damage + battle.enemyStrength + D.DIFFICULTIES[state.difficulty].damageBonus
        if (battle.enemyWeak > 0) damage = Math.floor(damage * 0.75)
        if (battle.playerVulnerable > 0) damage = Math.floor(damage * 1.5)
        const result = damagePlayer(state, damage, true)
        totalDamage += result.damage
        totalBlocked += result.blocked
        if (battle.playerThorns > 0 && battle.enemyHp > 0) {
          battle.enemyHp -= battle.playerThorns
          state.stats.damage += battle.playerThorns
        }
        if (state.hp <= 0 || battle.enemyHp <= 0) break
      }
      battleLog(state, '你受到 ' + totalDamage + ' 点伤害，格挡了 ' + totalBlocked + ' 点。')
    }
    if (state.hp <= 0) return
    if (battle.enemyHp <= 0) return

    if (move.block) battle.enemyBlock += move.block
    if (move.strength) battle.enemyStrength += move.strength
    if (move.weak) battle.playerWeak += move.weak
    if (move.vulnerable) battle.playerVulnerable += move.vulnerable
    if (move.burn) battle.playerBurn += move.burn
    if (move.heal) battle.enemyHp = Math.min(battle.enemyMaxHp, battle.enemyHp + move.heal)
  }

  function endTurn(state) {
    if (state.screen !== 'battle') return fail('现在不在战斗中')
    const battle = state.battle
    battle.discard.push(...battle.hand.splice(0))
    const vulnerableBeforeEnemy = battle.playerVulnerable
    if (battle.playerWeak > 0) battle.playerWeak -= 1

    if (battle.playerBurn > 0) {
      const burn = battle.playerBurn
      damagePlayer(state, burn, false)
      battle.playerBurn = Math.max(0, battle.playerBurn - 1)
      battleLog(state, '你身上的灼烧造成 ' + burn + ' 点伤害。')
      if (state.hp <= 0) {
        finishLoss(state)
        return ok()
      }
    }

    applyEnemyMove(state)
    if (state.hp <= 0) {
      finishLoss(state)
      return ok()
    }
    if (battle.enemyHp <= 0) {
      finishVictory(state)
      return ok()
    }

    if (battle.enemyBurn > 0) {
      const burn = battle.enemyBurn + (hasRelic(state, 'blackSalt') ? 1 : 0)
      battle.enemyHp -= burn
      state.stats.damage += burn
      battle.enemyBurn = Math.max(0, battle.enemyBurn - 1)
      battleLog(state, ENEMY[battle.enemyId].name + ' 的灼烧造成 ' + burn + ' 点伤害。')
      if (battle.enemyHp <= 0) {
        finishVictory(state)
        return ok()
      }
    }

    if (vulnerableBeforeEnemy > 0 && battle.playerVulnerable > 0) battle.playerVulnerable -= 1
    if (battle.enemyWeak > 0) battle.enemyWeak -= 1
    if (battle.enemyVulnerable > 0) battle.enemyVulnerable -= 1
    battle.moveCursor += 1
    state.stats.turns += 1
    beginPlayerTurn(state, false)
    return ok()
  }

  function advanceNode(state) {
    state.row += 1
    state.currentNode = null
    state.battle = null
    state.reward = null
    state.shop = null
    state.eventId = null
    if (state.row >= state.map.length) {
      if (state.act >= D.ACTS.length - 1) {
        state.screen = 'victory'
        return
      }
      state.act += 1
      state.row = 0
      state.map = generateActMap(state, state.act)
    }
    state.screen = 'route'
  }

  function chooseRewardCard(state, index) {
    if (state.screen !== 'reward' || !state.reward || state.reward.stage !== 'card') return fail('现在不能选择卡牌')
    let message
    if (index == null) {
      state.gold += 12
      message = '跳过卡牌，获得 12 金币'
    } else {
      const id = state.reward.cards[index]
      if (!id) return fail('没有这个卡牌奖励')
      state.deck.push(makeCard(state, id))
      message = '获得「' + CARD[id].name + '」'
    }
    if (state.reward.relics.length) {
      state.reward.stage = 'relic'
    } else {
      advanceNode(state)
    }
    return ok(message)
  }

  function chooseRewardRelic(state, index) {
    if (state.screen !== 'reward' || !state.reward || state.reward.stage !== 'relic') return fail('现在不能选择遗物')
    let message
    if (index == null) {
      state.gold += 20
      message = '放弃遗物，获得 20 金币'
    } else {
      const id = state.reward.relics[index]
      if (!id) return fail('没有这个遗物奖励')
      addRelic(state, id)
      message = '获得遗物「' + RELIC[id].name + '」'
    }
    advanceNode(state)
    return ok(message)
  }

  function upgradeRandom(state, amount) {
    const upgraded = []
    for (let i = 0; i < amount; i++) {
      const candidates = state.deck.filter((card) => !card.upgraded && CARD[card.id].rarity !== 'curse')
      if (!candidates.length) break
      const card = pick(state, candidates)
      card.upgraded = true
      upgraded.push(CARD[card.id].name)
    }
    return upgraded
  }

  function rest(state, choice, uid) {
    if (state.screen !== 'rest') return fail('现在不能休整')
    let message
    if (choice === 'heal') {
      const amount = Math.round(state.maxHp * 0.3) + (hasRelic(state, 'warmStone') ? 10 : 0)
      const before = state.hp
      state.hp = Math.min(state.maxHp, state.hp + amount)
      message = '恢复 ' + (state.hp - before) + ' 点生命'
    } else if (choice === 'maxHp') {
      state.maxHp += 4
      state.hp += 4
      message = '最大生命 +4'
    } else if (choice === 'upgrade') {
      const card = state.deck.find((item) => item.uid === uid)
      if (!card || card.upgraded || CARD[card.id].rarity === 'curse') return fail('请选择一张可升级的牌')
      card.upgraded = true
      message = CARD[card.id].name + ' 已升级'
    } else {
      return fail('未知休整方式')
    }
    advanceNode(state)
    return ok(message)
  }

  function applyEventEffects(state, effects) {
    if (effects.gold) state.gold = Math.max(0, state.gold + effects.gold)
    if (effects.maxHp) {
      state.maxHp = Math.max(20, state.maxHp + effects.maxHp)
      state.hp = Math.min(state.hp, state.maxHp)
    }
    if (effects.damage) state.hp = Math.max(1, state.hp - effects.damage)
    if (effects.heal) state.hp = Math.min(state.maxHp, state.hp + effects.heal)
    if (effects.healPct) state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * effects.healPct))
    if (effects.relic) {
      const ids = rollRelics(state, 1)
      if (ids.length) addRelic(state, ids[0])
      else state.gold += 50
    }
    if (effects.rareCard) state.deck.push(makeCard(state, rollCardId(state, 'rare')))
    if (effects.uncommonCard) state.deck.push(makeCard(state, rollCardId(state, 'noncommon')))
    if (effects.curse) state.deck.push(makeCard(state, 'doubt'))
    if (effects.upgradeRandom) upgradeRandom(state, effects.upgradeRandom)
    if (effects.removeBasic) {
      const basics = state.deck.filter((card) => card.id === 'strike' || card.id === 'guard')
      if (basics.length) {
        const target = pick(state, basics)
        state.deck.splice(state.deck.indexOf(target), 1)
      }
    }
  }

  function eventChoice(state, index) {
    if (state.screen !== 'event') return fail('现在不在事件中')
    const event = EVENT[state.eventId]
    const option = event && event.options[index]
    if (!option) return fail('没有这个选项')
    if (option.effects.gold < 0 && state.gold < -option.effects.gold) return fail('金币不足')
    if (option.effects.maxHp < 0 && state.maxHp + option.effects.maxHp < 20) return fail('最大生命不足')
    applyEventEffects(state, option.effects)
    const message = option.label + '：' + option.desc
    advanceNode(state)
    return ok(message)
  }

  function shopPrice(state, base) {
    return Math.round(base * (hasRelic(state, 'merchantScale') ? 0.8 : 1))
  }

  function buyShopCard(state, index) {
    if (state.screen !== 'shop') return fail('现在不在商店中')
    const item = state.shop.cards[index]
    if (!item || item.sold) return fail('这件商品已售出')
    if (state.gold < item.cost) return fail('金币不足')
    state.gold -= item.cost
    item.sold = true
    state.deck.push(makeCard(state, item.id))
    return ok('获得「' + CARD[item.id].name + '」')
  }

  function buyShopRelic(state, index) {
    if (state.screen !== 'shop') return fail('现在不在商店中')
    const item = state.shop.relics[index]
    if (!item || item.sold) return fail('这件商品已售出')
    if (state.gold < item.cost) return fail('金币不足')
    state.gold -= item.cost
    item.sold = true
    addRelic(state, item.id)
    return ok('获得遗物「' + RELIC[item.id].name + '」')
  }

  function shopRemove(state, uid) {
    if (state.screen !== 'shop') return fail('现在不在商店中')
    if (state.shop.removeSold) return fail('这家商店只能移除一张牌')
    const index = state.deck.findIndex((card) => card.uid === uid)
    if (index < 0) return fail('找不到这张牌')
    if (state.deck.length <= 5) return fail('牌组至少保留 5 张牌')
    const cost = shopPrice(state, 60 + state.stats.removals * 25)
    if (state.gold < cost) return fail('金币不足')
    state.gold -= cost
    state.shop.removeSold = true
    state.stats.removals += 1
    const removed = state.deck.splice(index, 1)[0]
    return ok('已移除「' + CARD[removed.id].name + '」')
  }

  function leaveShop(state) {
    if (state.screen !== 'shop') return fail('现在不在商店中')
    advanceNode(state)
    return ok()
  }

  function recordMeta(meta, state) {
    const result = Object.assign(newMeta(), meta || {})
    result.codex = Object.assign(newMeta().codex, meta && meta.codex || {})
    result.unlockedKits = Array.from(new Set(result.unlockedKits.concat(['pilgrim'])))
    result.bosses = Array.from(new Set(result.bosses.concat(state.stats.bosses)))
    result.codex.cards = Array.from(new Set(result.codex.cards.concat(state.deck.map((card) => card.id))))
    result.codex.relics = Array.from(new Set(result.codex.relics.concat(state.relics)))
    result.codex.enemies = Array.from(new Set(result.codex.enemies.concat(state.stats.encountered)))
    const floor = Math.min(D.ACTS.length * 7, state.act * 7 + state.row)
    result.bestFloor = Math.max(result.bestFloor, floor)
    result.bestTurns = Math.max(result.bestTurns, state.stats.turns)
    if (result.bosses.indexOf('bellMaker') >= 0 && result.unlockedKits.indexOf('blade') < 0) result.unlockedKits.push('blade')
    if (state.screen === 'victory') {
      if (result.unlockedKits.indexOf('occult') < 0) result.unlockedKits.push('occult')
      result.maxDifficulty = Math.max(result.maxDifficulty, Math.min(D.DIFFICULTIES.length - 1, state.difficulty + 1))
    }
    if ((state.screen === 'gameover' || state.screen === 'victory') && !state.metaRecorded) {
      state.metaRecorded = true
      result.runs += 1
      if (state.screen === 'victory') result.wins += 1
      result.lastRun = {
        won: state.screen === 'victory',
        kitId: state.kitId,
        difficulty: state.difficulty,
        floor,
        turns: state.stats.turns,
        kills: state.stats.kills,
        endedAt: Date.now()
      }
    }
    return result
  }

  const API = {
    newMeta, newRun, cardInfo, cardValues, getRouteOptions, enterNode, playCard, endTurn,
    chooseRewardCard, chooseRewardRelic, rest, eventChoice, buyShopCard, buyShopRelic,
    shopRemove, leaveShop, intentInfo, recordMeta, addRelic, upgradeRandom,
    cardById: (id) => CARD[id], relicById: (id) => RELIC[id], enemyById: (id) => ENEMY[id],
    eventById: (id) => EVENT[id], kitById: (id) => KIT[id], shopPrice, hashSeed
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = API
  root.EmberLogic = API
})(typeof window !== 'undefined' ? window : globalThis)
