'use strict'

const assert = require('assert')
const D = require('../js/data.js')
const L = require('../js/logic.js')
const Codec = require('../js/save-codec.js')

let checks = 0
function test(name, fn) {
  fn()
  checks += 1
  console.log('ok - ' + name)
}

function startEnemy(enemyId, kitId) {
  const state = L.newRun(kitId || 'pilgrim', 0, 'test-' + enemyId)
  const enemy = L.enemyById(enemyId)
  state.map[0] = [{ id: 'test-node', type: enemy.kind, enemyId, act: 0, row: 0, column: 0 }]
  const result = L.enterNode(state, 'test-node')
  assert(result.ok)
  return state
}

function forceWin(state) {
  assert.strictEqual(state.screen, 'battle')
  state.battle.enemyHp = 1
  let attack = state.deck.find((card) => L.cardValues(card).damage)
  if (!attack) {
    attack = { uid: 'test-attack', id: 'meteor', upgraded: true }
    state.deck.push(attack)
  }
  state.battle.hand = [attack.uid]
  state.battle.energy = 99
  const result = L.playCard(state, attack.uid)
  assert(result.ok)
  assert.strictEqual(state.screen, 'reward')
}

function finishReward(state) {
  if (state.reward.stage === 'card') assert(L.chooseRewardCard(state, null).ok)
  if (state.reward && state.reward.stage === 'relic') assert(L.chooseRewardRelic(state, 0).ok)
}

test('content references and card descriptions are complete', () => {
  assert.strictEqual(D.ACTS.length, 3)
  assert(D.CARDS.length >= 28)
  assert(D.RELICS.length >= 20)
  assert(D.ENEMIES.length >= 18)
  assert(D.EVENTS.length >= 8)
  for (const card of D.CARDS) {
    const info = L.cardInfo({ uid: card.id, id: card.id, upgraded: false })
    assert(!info.desc.includes('{'), card.id + ' has an unresolved token')
    assert(info.name)
    for (const key of Object.keys(card.up || {})) assert(Object.prototype.hasOwnProperty.call(card, key), card.id + ' upgrade adds unknown field ' + key)
  }
  for (const enemy of D.ENEMIES) {
    assert(enemy.hp > 0)
    for (const phase of enemy.phases) for (const id of phase.pattern) assert(enemy.moves[id], enemy.id + ' missing move ' + id)
  }
})

test('same seed generates the same complete route', () => {
  const a = L.newRun('pilgrim', 0, 'repeatable')
  const b = L.newRun('pilgrim', 0, 'repeatable')
  assert.deepStrictEqual(a.map, b.map)
  assert.deepStrictEqual(a.deck, b.deck)
  const c = L.newRun('pilgrim', 0, 'different')
  assert.notDeepStrictEqual(a.map, c.map)
})

test('first battle draws five cards and exposes a resolved intent', () => {
  const state = startEnemy('gnawer')
  assert.strictEqual(state.battle.hand.length, 5)
  assert.strictEqual(state.battle.energy, 3)
  assert(L.intentInfo(state).desc.length > 0)
})

test('playing a card spends energy and moves it to discard', () => {
  const state = startEnemy('gnawer')
  const strike = state.deck.find((card) => card.id === 'strike')
  state.battle.hand = [strike.uid]
  const hp = state.battle.enemyHp
  assert(L.playCard(state, strike.uid).ok)
  assert.strictEqual(state.battle.energy, 2)
  assert(state.battle.enemyHp < hp)
  assert(state.battle.discard.includes(strike.uid))
})

test('curse and unaffordable cards cannot be played', () => {
  const state = startEnemy('gnawer')
  const curse = { uid: 'curse-test', id: 'doubt', upgraded: false }
  state.deck.push(curse)
  state.battle.hand = [curse.uid]
  assert(!L.playCard(state, curse.uid).ok)
  const meteor = { uid: 'meteor-test', id: 'meteor', upgraded: false }
  state.deck.push(meteor)
  state.battle.hand = [meteor.uid]
  state.battle.energy = 0
  assert(!L.playCard(state, meteor.uid).ok)
})

test('block absorbs enemy attacks and burn ignores block', () => {
  const state = startEnemy('gnawer')
  state.battle.intent = 'bite'
  state.battle.playerBlock = 20
  const hp = state.hp
  assert(L.endTurn(state).ok)
  assert.strictEqual(state.hp, hp)
  state.battle.playerBlock = 20
  state.battle.playerBurn = 4
  state.battle.intent = 'guard'
  L.endTurn(state)
  assert.strictEqual(state.hp, hp - 4)
})

test('vulnerable and weak change exact enemy intent', () => {
  const state = startEnemy('gnawer')
  const normal = L.intentInfo(state)
  const normalDamage = parseInt(normal.desc.match(/\d+/)[0], 10)
  state.battle.enemyWeak = 1
  const weakened = parseInt(L.intentInfo(state).desc.match(/\d+/)[0], 10)
  assert(weakened < normalDamage)
  state.battle.enemyWeak = 0
  state.battle.playerVulnerable = 1
  const vulnerable = parseInt(L.intentInfo(state).desc.match(/\d+/)[0], 10)
  assert(vulnerable > normalDamage)
})

test('every non-curse card can resolve without rules errors', () => {
  for (const card of D.CARDS.filter((item) => item.rarity !== 'curse')) {
    const state = startEnemy('giant')
    const instance = { uid: 'all-' + card.id, id: card.id, upgraded: true }
    state.deck.push(instance)
    state.battle.hand = [instance.uid]
    state.battle.energy = 99
    const result = L.playCard(state, instance.uid)
    assert(result.ok, card.id + ': ' + result.msg)
  }
})

test('every enemy can start and complete an enemy action', () => {
  for (const enemy of D.ENEMIES) {
    const state = startEnemy(enemy.id)
    state.hp = 500
    state.maxHp = 500
    assert(L.intentInfo(state).name)
    assert(L.endTurn(state).ok, enemy.id)
    assert(state.screen === 'battle' || state.screen === 'gameover' || state.screen === 'reward')
  }
})

test('victory reward can be skipped and route advances', () => {
  const state = startEnemy('gnawer')
  const gold = state.gold
  forceWin(state)
  assert(state.gold > gold)
  const row = state.row
  assert(L.chooseRewardCard(state, null).ok)
  assert.strictEqual(state.row, row + 1)
  assert.strictEqual(state.screen, 'route')
})

test('elite reward grants a relic option', () => {
  const state = startEnemy('bellGuard')
  forceWin(state)
  assert(L.chooseRewardCard(state, 0).ok)
  assert.strictEqual(state.reward.stage, 'relic')
  assert.strictEqual(state.reward.relics.length, 1)
  const before = state.relics.length
  assert(L.chooseRewardRelic(state, 0).ok)
  assert.strictEqual(state.relics.length, before + 1)
})

test('boss reward raises maximum health and unlocks the blade kit', () => {
  const state = startEnemy('bellMaker')
  state.map = new Array(7)
  state.row = 6
  state.currentNode.row = 6
  const maxHp = state.maxHp
  forceWin(state)
  assert.strictEqual(state.maxHp, maxHp + 4)
  let meta = L.recordMeta(L.newMeta(), state)
  assert(meta.unlockedKits.includes('blade'))
  finishReward(state)
  assert.strictEqual(state.act, 1)
  assert.strictEqual(state.row, 0)
})

test('rest healing, max health and upgrades advance exactly once', () => {
  for (const choice of ['heal', 'maxHp', 'upgrade']) {
    const state = L.newRun('pilgrim', 0, 'rest-' + choice)
    state.screen = 'rest'
    state.hp = 30
    const row = state.row
    const result = L.rest(state, choice, state.deck[0].uid)
    assert(result.ok)
    assert.strictEqual(state.row, row + 1)
    if (choice === 'heal') assert(state.hp > 30)
    if (choice === 'maxHp') assert.strictEqual(state.maxHp, 82)
    if (choice === 'upgrade') assert(state.deck[0].upgraded)
  }
})

test('all event options resolve and paid options reject insufficient gold', () => {
  for (const event of D.EVENTS) {
    for (let index = 0; index < event.options.length; index++) {
      const state = L.newRun('pilgrim', 0, event.id + '-' + index)
      state.screen = 'event'
      state.eventId = event.id
      state.gold = 200
      const result = L.eventChoice(state, index)
      assert(result.ok, event.id + '-' + index)
      assert.strictEqual(state.screen, 'route')
    }
  }
  const state = L.newRun('pilgrim', 0, 'poor-gambler')
  state.screen = 'event'
  state.eventId = 'gambler'
  state.gold = 0
  assert(!L.eventChoice(state, 0).ok)
})

test('shop purchases, removal and leaving preserve invariants', () => {
  const state = L.newRun('pilgrim', 0, 'shop')
  state.gold = 1000
  state.map[0] = [{ id: 'shop-node', type: 'shop', act: 0, row: 0, column: 0 }]
  assert(L.enterNode(state, 'shop-node').ok)
  const cards = state.deck.length
  assert(L.buyShopCard(state, 0).ok)
  assert.strictEqual(state.deck.length, cards + 1)
  assert(!L.buyShopCard(state, 0).ok)
  assert(L.buyShopRelic(state, 0).ok)
  const target = state.deck[0]
  assert(L.shopRemove(state, target.uid).ok)
  assert(!state.deck.includes(target))
  assert(!L.shopRemove(state, state.deck[0].uid).ok)
  assert(L.leaveShop(state).ok)
  assert.strictEqual(state.screen, 'route')
})

test('difficulty scales health and exact attack damage', () => {
  const normal = startEnemy('gnawer')
  const hard = L.newRun('pilgrim', 3, 'hard')
  hard.map[0] = [{ id: 'hard-node', type: 'battle', enemyId: 'gnawer', act: 0, row: 0, column: 0 }]
  L.enterNode(hard, 'hard-node')
  assert(hard.battle.enemyMaxHp > normal.battle.enemyMaxHp)
  assert(parseInt(L.intentInfo(hard).desc.match(/\d+/)[0], 10) > parseInt(L.intentInfo(normal).desc.match(/\d+/)[0], 10))
})

test('winning records once and unlocks the next difficulty and occult kit', () => {
  const state = L.newRun('pilgrim', 0, 'winner')
  state.screen = 'victory'
  state.act = 2
  state.row = 7
  let meta = L.newMeta()
  meta = L.recordMeta(meta, state)
  meta = L.recordMeta(meta, state)
  assert.strictEqual(meta.runs, 1)
  assert.strictEqual(meta.wins, 1)
  assert.strictEqual(meta.bestFloor, 21)
  assert.strictEqual(meta.maxDifficulty, 1)
  assert(meta.unlockedKits.includes('occult'))
})

test('JSON round-trip preserves a mid-combat deterministic state', () => {
  const state = startEnemy('mirror')
  const restored = JSON.parse(JSON.stringify(state))
  assert.deepStrictEqual(L.intentInfo(restored), L.intentInfo(state))
  assert.strictEqual(L.endTurn(restored).ok, true)
  assert.strictEqual(L.endTurn(state).ok, true)
  assert.deepStrictEqual(restored, state)
})

test('save codec round-trips Chinese seeds and all run state', () => {
  const run = L.newRun('pilgrim', 0, '中文种子')
  const meta = L.newMeta()
  const encoded = Codec.encode({ run, meta })
  assert(encoded.startsWith('EMBER1.'))
  const decoded = Codec.decode(encoded)
  assert(decoded.ok)
  assert.deepStrictEqual(decoded.data.run, run)
  assert.deepStrictEqual(decoded.data.meta, meta)
})

test('save codec preserves mid-battle and blank-slot payloads', () => {
  const run = startEnemy('gnawer')
  const meta = L.newMeta()
  const battle = Codec.decode(Codec.encode({ run, meta }))
  assert(battle.ok)
  assert.deepStrictEqual(battle.data.run.battle, run.battle)
  const blank = Codec.decode(Codec.encode({ run: null, meta }))
  assert(blank.ok)
  assert.strictEqual(blank.data.run, null)
})

test('save codec rejects corruption and structurally unsafe imports', () => {
  const run = L.newRun('pilgrim', 0, 'safe-import')
  const meta = L.newMeta()
  const encoded = Codec.encode({ run, meta })
  const parts = encoded.split('.')
  assert(!Codec.decode(parts[0] + '.' + parts[1].slice(0, -1) + (parts[1].endsWith('A') ? 'B' : 'A') + '.' + parts[2]).ok)
  assert(!Codec.decode('EMBER1.invalid.' + parts[2]).ok)
  assert(!Codec.decode('').ok)
  const invalid = JSON.parse(JSON.stringify({ run, meta }))
  invalid.run.deck[0].id = 'unknown-card'
  assert(!Codec.validate(invalid))
  assert.throws(() => Codec.encode(invalid))
  const duplicate = JSON.parse(JSON.stringify({ run, meta }))
  duplicate.run.deck[1].uid = duplicate.run.deck[0].uid
  assert(!Codec.validate(duplicate))
})

console.log('\n' + checks + ' tests passed')
