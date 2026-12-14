'use strict'

const D = require('../js/data.js')
const L = require('../js/logic.js')

function routeChoice(state) {
  const nodes = L.getRouteOptions(state)
  const hpRate = state.hp / state.maxHp
  return nodes.slice().sort((a, b) => scoreNode(b, hpRate, state) - scoreNode(a, hpRate, state))[0]
}

function scoreNode(node, hpRate, state) {
  if (node.type === 'boss') return 100
  if (node.type === 'rest') return hpRate < 0.72 ? 90 : 38
  if (node.type === 'treasure') return 72
  if (node.type === 'shop') return state.gold >= 70 ? 68 : 30
  if (node.type === 'elite') return hpRate > 0.65 ? 76 : 12
  if (node.type === 'battle') return 58
  if (node.type === 'event') return hpRate > 0.45 ? 55 : 25
  return 0
}

function attackValue(state, values) {
  if (!values.damage) return 0
  let base = values.damage
  if (values.executeBonus && state.battle.enemyHp <= state.battle.enemyMaxHp / 2) base += values.executeBonus
  if (values.skillBonus && state.battle.previousCardType === 'skill') base += values.skillBonus
  return base * (values.hits || 1)
}

function cardScore(state, instance) {
  const card = L.cardValues(instance)
  const battle = state.battle
  const intent = L.intentInfo(state)
  const incoming = intent.damage ? Number(intent.desc.match(/攻击 (\d+)/)[1]) * intent.hits : 0
  let score = attackValue(state, card) * 2
  if (card.block) score += card.block * (incoming > battle.playerBlock ? 3.2 : 0.35)
  if (card.draw) score += card.draw * 7
  if (card.energy) score += card.energy * 8
  if (card.heal) score += card.heal * (state.hp < state.maxHp * 0.6 ? 3 : 0.5)
  if (card.burn) score += card.burn * 2.2
  if (card.weak) score += card.weak * incoming * 0.3
  if (card.vulnerable) score += card.vulnerable * 7
  if (card.strength) score += card.strength * 12
  if (card.thorns) score += card.thorns * incoming * 0.25
  if (card.drawPerTurn) score += card.drawPerTurn * (battle.turn <= 2 ? 40 : 16)
  if (card.blockPerTurn) score += card.blockPerTurn * (battle.turn <= 2 ? 32 : 13)
  if (card.selfDamage) score -= card.selfDamage * (state.hp < 20 ? 20 : 1.5)
  if (card.type === 'power' && battle.turn > 5) score -= 12
  score -= card.cost * 0.2
  return score
}

function playCombat(state) {
  let guard = 0
  while (state.screen === 'battle' && guard++ < 1000) {
    let played = false
    let innerGuard = 0
    while (state.screen === 'battle' && innerGuard++ < 50) {
      const playable = state.battle.hand
        .map((uid) => state.deck.find((card) => card.uid === uid))
        .filter((card) => card && !L.cardValues(card).unplayable && L.cardValues(card).cost <= state.battle.energy)
        .sort((a, b) => cardScore(state, b) - cardScore(state, a))
      if (!playable.length) break
      const result = L.playCard(state, playable[0].uid)
      if (!result.ok) throw new Error(result.msg)
      played = true
    }
    if (state.screen === 'battle') {
      const result = L.endTurn(state)
      if (!result.ok) throw new Error(result.msg)
    }
    if (!played && state.screen === 'battle' && state.battle.turn > 60) throw new Error('combat stalled')
  }
}

function chooseReward(state) {
  if (state.reward.stage === 'card') {
    const preference = { rare: 3, uncommon: 2, common: 1 }
    let best = 0
    for (let i = 1; i < state.reward.cards.length; i++) {
      if (preference[L.cardById(state.reward.cards[i]).rarity] > preference[L.cardById(state.reward.cards[best]).rarity]) best = i
    }
    if (state.deck.length >= 19 && L.cardById(state.reward.cards[best]).rarity === 'common') L.chooseRewardCard(state, null)
    else L.chooseRewardCard(state, best)
  }
  if (state.reward && state.reward.stage === 'relic') {
    const preferred = ['glassFeather', 'hourglass', 'phoenixAsh', 'blackSalt', 'heavyDie', 'whetstone', 'ironSeal']
    let best = 0
    for (let i = 0; i < state.reward.relics.length; i++) {
      const a = preferred.indexOf(state.reward.relics[i])
      const b = preferred.indexOf(state.reward.relics[best])
      if (a >= 0 && (b < 0 || a < b)) best = i
    }
    L.chooseRewardRelic(state, best)
  }
}

function chooseEvent(state) {
  const event = L.eventById(state.eventId)
  let best = -1
  let bestScore = -Infinity
  event.options.forEach((option, index) => {
    const fx = option.effects
    if (fx.gold < 0 && state.gold < -fx.gold) return
    if (fx.maxHp < 0 && state.maxHp + fx.maxHp < 20) return
    let score = 0
    score += (fx.heal || 0) * (state.hp < state.maxHp * 0.65 ? 2 : 0.4)
    score += (fx.healPct || 0) * state.maxHp * (state.hp < state.maxHp * 0.65 ? 2 : 0.4)
    score += (fx.maxHp || 0) * 3
    score += (fx.gold || 0) * 0.35
    score += fx.relic ? 45 : 0
    score += fx.rareCard ? 26 : 0
    score += fx.uncommonCard ? 15 : 0
    score += (fx.upgradeRandom || 0) * 14
    score += fx.removeBasic ? 26 : 0
    score -= (fx.damage || 0) * (state.hp < 25 ? 20 : 1)
    score -= fx.curse ? 32 : 0
    if (score > bestScore) { best = index; bestScore = score }
  })
  const result = L.eventChoice(state, best)
  if (!result.ok) throw new Error(result.msg)
}

function chooseRest(state) {
  if (state.hp < state.maxHp * 0.74) return L.rest(state, 'heal')
  const target = state.deck.find((card) => !card.upgraded && card.id !== 'doubt' && L.cardById(card.id).rarity !== 'starter') || state.deck.find((card) => !card.upgraded && card.id !== 'doubt')
  return target ? L.rest(state, 'upgrade', target.uid) : L.rest(state, 'maxHp')
}

function chooseShop(state) {
  for (let i = 0; i < state.shop.relics.length; i++) {
    const item = state.shop.relics[i]
    if (!item.sold && state.gold >= item.cost) L.buyShopRelic(state, i)
  }
  if (state.deck.length < 17) {
    for (let i = 0; i < state.shop.cards.length; i++) {
      const item = state.shop.cards[i]
      if (!item.sold && state.gold >= item.cost && item.rarity !== 'common') L.buyShopCard(state, i)
    }
  }
  if (!state.shop.removeSold && state.deck.length > 11) {
    const target = state.deck.find((card) => card.id === 'strike') || state.deck.find((card) => card.id === 'doubt') || state.deck.find((card) => card.id === 'guard')
    if (target) L.shopRemove(state, target.uid)
  }
  L.leaveShop(state)
}

function runOne(kit, difficulty, seed) {
  const state = L.newRun(kit, difficulty, seed)
  let guard = 0
  while (state.screen !== 'gameover' && state.screen !== 'victory' && guard++ < 300) {
    if (state.screen === 'route') {
      const node = routeChoice(state)
      const result = L.enterNode(state, node.id)
      if (!result.ok) throw new Error(result.msg)
    } else if (state.screen === 'battle') playCombat(state)
    else if (state.screen === 'reward') chooseReward(state)
    else if (state.screen === 'event') chooseEvent(state)
    else if (state.screen === 'rest') {
      const result = chooseRest(state)
      if (!result.ok) throw new Error(result.msg)
    } else if (state.screen === 'shop') chooseShop(state)
    else throw new Error('unknown screen ' + state.screen)
  }
  if (guard >= 300) throw new Error('run stalled')
  return state
}

const count = Number(process.argv[2] || 60)
for (const kit of D.KITS.map((item) => item.id)) {
  for (let difficulty = 0; difficulty < D.DIFFICULTIES.length; difficulty++) {
    let wins = 0
    let floors = 0
    let turns = 0
    let bosses = 0
    for (let i = 0; i < count; i++) {
      const state = runOne(kit, difficulty, 'sim-' + kit + '-' + difficulty + '-' + i)
      if (state.screen === 'victory') wins += 1
      floors += Math.min(21, state.act * 7 + state.row)
      turns += state.stats.turns
      bosses += state.stats.bosses.length
    }
    console.log(JSON.stringify({ kit, difficulty, runs: count, winRate: Math.round(wins / count * 100) + '%', averageFloor: (floors / count).toFixed(1), averageTurns: (turns / count).toFixed(1), averageBosses: (bosses / count).toFixed(1) }))
  }
}
