;(function (root) {
  'use strict'

  const D = root.EmberData
  const PREFIX = 'EMBER1.'
  const SCREENS = ['route', 'battle', 'reward', 'rest', 'event', 'shop', 'gameover', 'victory']
  const CARD_IDS = new Set(D.CARDS.map((item) => item.id))
  const RELIC_IDS = new Set(D.RELICS.map((item) => item.id))
  const ENEMY_IDS = new Set(D.ENEMIES.map((item) => item.id))
  const EVENT_IDS = new Set(D.EVENTS.map((item) => item.id))
  const KIT_IDS = new Set(D.KITS.map((item) => item.id))

  function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value)
  }

  function validNumber(value, min, max) {
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
  }

  function validIdList(list, allowed, unique) {
    if (!Array.isArray(list)) return false
    if (unique && new Set(list).size !== list.length) return false
    return list.every((id) => typeof id === 'string' && allowed.has(id))
  }

  function validMeta(meta) {
    if (!isObject(meta) || meta.version !== 1) return false
    if (!validNumber(meta.runs, 0, 10000000) || !validNumber(meta.wins, 0, 10000000)) return false
    if (!validNumber(meta.bestFloor, 0, 21) || !validNumber(meta.bestTurns, 0, 100000000)) return false
    if (!Number.isInteger(meta.maxDifficulty) || meta.maxDifficulty < 0 || meta.maxDifficulty >= D.DIFFICULTIES.length) return false
    if (!validIdList(meta.unlockedKits, KIT_IDS, true) || meta.unlockedKits.indexOf('pilgrim') < 0) return false
    if (!validIdList(meta.bosses, ENEMY_IDS, true) || !isObject(meta.codex)) return false
    if (!validIdList(meta.codex.cards, CARD_IDS, true)) return false
    if (!validIdList(meta.codex.relics, RELIC_IDS, true)) return false
    if (!validIdList(meta.codex.enemies, ENEMY_IDS, true)) return false
    return meta.lastRun == null || isObject(meta.lastRun)
  }

  function validBattle(run) {
    const battle = run.battle
    if (!isObject(battle) || !ENEMY_IDS.has(battle.enemyId)) return false
    if (!validNumber(battle.enemyHp, -100000, 100000) || !validNumber(battle.enemyMaxHp, 1, 100000)) return false
    if (!Number.isInteger(battle.turn) || battle.turn < 1 || battle.turn > 100000) return false
    if (!validNumber(battle.energy, 0, 1000) || !Array.isArray(battle.log)) return false
    const uids = new Set(run.deck.map((card) => card.uid))
    return ['hand', 'drawPile', 'discard', 'exhaust'].every((key) => {
      return Array.isArray(battle[key]) && battle[key].length <= 500 && battle[key].every((uid) => typeof uid === 'string' && uids.has(uid))
    })
  }

  function validRun(run) {
    if (run == null) return true
    if (!isObject(run) || run.version !== 1 || !KIT_IDS.has(run.kitId) || SCREENS.indexOf(run.screen) < 0) return false
    if (!Number.isInteger(run.difficulty) || run.difficulty < 0 || run.difficulty >= D.DIFFICULTIES.length) return false
    if (!Number.isInteger(run.act) || run.act < 0 || run.act >= D.ACTS.length) return false
    if (!Number.isInteger(run.row) || run.row < 0 || run.row > 7) return false
    if (!validNumber(run.hp, 0, 10000) || !validNumber(run.maxHp, 20, 10000) || run.hp > run.maxHp) return false
    if (!validNumber(run.gold, 0, 100000000) || !validNumber(run.rng, 0, 4294967295)) return false
    if (!Number.isInteger(run.nextUid) || run.nextUid < 1 || run.nextUid > 1000000) return false
    if (typeof run.seedText !== 'string' || run.seedText.length > 64) return false
    if (!Array.isArray(run.deck) || run.deck.length < 1 || run.deck.length > 200) return false
    const uids = new Set()
    for (const card of run.deck) {
      if (!isObject(card) || !CARD_IDS.has(card.id) || typeof card.uid !== 'string' || !/^c\d+$/.test(card.uid)) return false
      if (uids.has(card.uid) || typeof card.upgraded !== 'boolean') return false
      uids.add(card.uid)
    }
    if (!validIdList(run.relics, RELIC_IDS, true) || !validIdList(run.seenEvents, EVENT_IDS, false)) return false
    if (!Array.isArray(run.map) || run.map.length !== 7 || !run.map.every((row) => Array.isArray(row) && row.length >= 1 && row.length <= 3)) return false
    for (const row of run.map) {
      for (const node of row) {
        if (!isObject(node) || typeof node.id !== 'string' || !D.NODE_TYPES[node.type]) return false
        if (node.enemyId != null && !ENEMY_IDS.has(node.enemyId)) return false
        if (node.eventId != null && !EVENT_IDS.has(node.eventId)) return false
      }
    }
    if (!isObject(run.stats) || !validIdList(run.stats.encountered, ENEMY_IDS, true)) return false
    if (!validIdList(run.stats.bosses, ENEMY_IDS, true)) return false
    if (!['kills', 'elites', 'turns', 'cardsPlayed', 'damage', 'removals'].every((key) => validNumber(run.stats[key], 0, 100000000))) return false
    if (!validNumber(run.stats.startedAt, 0, 9999999999999)) return false
    if (run.screen === 'battle' && !validBattle(run)) return false
    if (run.screen === 'event' && !EVENT_IDS.has(run.eventId)) return false
    if (run.screen === 'reward' && (!isObject(run.reward) || !Array.isArray(run.reward.cards) || !Array.isArray(run.reward.relics))) return false
    if (run.screen === 'reward' && (!validIdList(run.reward.cards, CARD_IDS, false) || !validIdList(run.reward.relics, RELIC_IDS, false))) return false
    if (run.screen === 'shop' && (!isObject(run.shop) || !Array.isArray(run.shop.cards) || !Array.isArray(run.shop.relics))) return false
    return true
  }

  function validate(payload) {
    return isObject(payload) && validRun(payload.run) && validMeta(payload.meta)
  }

  function checksum(text) {
    let hash = 2166136261
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    return (hash >>> 0).toString(36)
  }

  function encodeBytes(text) {
    const bytes = new TextEncoder().encode(text)
    let binary = ''
    for (let i = 0; i < bytes.length; i += 32768) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768))
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  }

  function decodeBytes(encoded) {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4))
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  }

  function encode(payload) {
    const data = {
      format: 'ember-route-save',
      version: 1,
      exportedAt: new Date().toISOString(),
      run: payload.run || null,
      meta: payload.meta
    }
    if (!validate(data)) throw new Error('当前存档结构不完整，无法导出')
    const body = encodeBytes(JSON.stringify(data))
    return PREFIX + body + '.' + checksum(body)
  }

  function decode(text) {
    try {
      const encoded = String(text || '').trim()
      if (!encoded || encoded.length > 2000000) return { ok: false, error: '编码为空或长度超出限制' }
      const parts = encoded.split('.')
      if (parts.length !== 3 || parts[0] !== 'EMBER1') return { ok: false, error: '不是有效的余烬旅人存档编码' }
      if (!/^[A-Za-z0-9_-]+$/.test(parts[1]) || checksum(parts[1]) !== parts[2]) return { ok: false, error: '存档编码已损坏，校验不一致' }
      const data = JSON.parse(decodeBytes(parts[1]))
      if (data.format !== 'ember-route-save' || data.version !== 1 || !validate(data)) return { ok: false, error: '存档内容不符合当前版本' }
      return { ok: true, data: { run: data.run, meta: data.meta, exportedAt: data.exportedAt } }
    } catch (error) {
      return { ok: false, error: '无法解析这段存档编码' }
    }
  }

  const API = { encode, decode, validate }
  if (typeof module !== 'undefined' && module.exports) module.exports = API
  root.EmberCodec = API
})(typeof window !== 'undefined' ? window : globalThis)
