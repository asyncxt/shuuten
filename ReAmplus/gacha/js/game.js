/* 音游抽卡 · 规则与存档
   抽卡、升级、保底、成就、每日签到都在这里；界面只负责画。 */
;(function (root) {
  'use strict'

  const D = root.GachaData
  const ORDER = ['N', 'R', 'SR', 'SSR', 'UR']
  const IDX = {}
  ORDER.forEach((r, i) => { IDX[r] = i })

  const CARDS = D.cards
  const PACKS = D.packs
  const ACHIEVEMENTS = D.achievements
  const CARD_BY_ID = {}
  CARDS.forEach((c) => { CARD_BY_ID[c.id] = c })
  const PACK_BY_ID = {}
  PACKS.forEach((p) => { PACK_BY_ID[p.id] = p })

  const SAVE_KEY = 'reamplus.gacha.v1'
  const MAX_LEVEL = 30
  const XP_BY_RARITY = { N: 6, R: 10, SR: 16, SSR: 26, UR: 40 }
  const XP_NEW_BONUS = 12
  const REFUND = { N: 3, R: 8, SR: 20, SSR: 60, UR: 150 }
  const PITY = { SR: 10, SSR: 40, UR: 120 }
  const DAILY_DUST = 25

  function todayKey(d) {
    const t = d || new Date()
    const m = String(t.getMonth() + 1).padStart(2, '0')
    const day = String(t.getDate()).padStart(2, '0')
    return t.getFullYear() + '-' + m + '-' + day
  }

  function yesterdayKey(now) {
    const t = now ? new Date(now.getTime()) : new Date()
    t.setDate(t.getDate() - 1)
    return todayKey(t)
  }

  function defaultState() {
    return {
      v: 1,
      level: 1,
      xp: 0,
      dust: 200,
      spent: 0,
      owned: {},
      packs: { normal: 1 },
      pulls: {
        total: 0,
        ten: 0,
        byRarity: { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 },
        since: { SR: 0, SSR: 0, UR: 0 },
        maxSSR: 0
      },
      achievements: {},
      daily: { date: '', streak: 0 },
      gameRewards: {},
      log: [],
      createdAt: Date.now()
    }
  }

  function normalize(s) {
    const d = defaultState()
    if (!s || typeof s !== 'object') return d
    for (const k of Object.keys(d)) if (s[k] == null) s[k] = d[k]
    if (typeof s.owned !== 'object') s.owned = {}
    if (typeof s.packs !== 'object') s.packs = {}
    if (!s.pulls || typeof s.pulls !== 'object') s.pulls = d.pulls
    if (!s.pulls.byRarity) s.pulls.byRarity = d.pulls.byRarity
    if (!s.pulls.since) s.pulls.since = { SR: 0, SSR: 0, UR: 0 }
    if (!Array.isArray(s.log)) s.log = []
    if (!s.daily || typeof s.daily !== 'object') s.daily = { date: '', streak: 0 }
    if (!s.gameRewards) s.gameRewards = {}
    if (!s.achievements) s.achievements = {}
    if (typeof s.level !== 'number') s.level = 1
    if (s.level > MAX_LEVEL) s.level = MAX_LEVEL
    return s
  }

  function load() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(SAVE_KEY)
      if (!raw) return defaultState()
      const s = JSON.parse(raw)
      if (!s || s.v !== 1) return defaultState()
      return normalize(s)
    } catch (e) {
      return defaultState()
    }
  }

  function save(state) {
    try {
      if (root.localStorage) root.localStorage.setItem(SAVE_KEY, JSON.stringify(state))
    } catch (e) { /* 隐私模式下写不进去，忽略 */ }
  }

  function levelNeed(level) {
    return 50 + (level - 1) * 15
  }

  function odds(level) {
    const L = Math.max(1, Math.min(MAX_LEVEL, level || 1))
    return {
      N: Math.max(18, 55 - 0.8 * L),
      R: 28 + 0.15 * L,
      SR: 12 + 0.3 * L,
      SSR: 4 + 0.22 * L,
      UR: 1 + 0.14 * L
    }
  }

  function packPool(pack) {
    const p = pack.pool || { kind: 'all' }
    if (p.kind === 'tag') return CARDS.filter((c) => c.tags.indexOf(p.tag) >= 0)
    if (p.kind === 'game') return CARDS.filter((c) => c.games.indexOf(p.game) >= 0)
    if (p.kind === 'rarities') return CARDS.filter((c) => p.rarities.indexOf(c.rarity) >= 0)
    return CARDS.slice()
  }

  // 池子里实际能出哪些稀有度
  function poolTiers(pool) {
    const set = {}
    for (const c of pool) set[c.rarity] = true
    return ORDER.filter((r) => set[r])
  }

  function nearestTier(rarity, tiers) {
    const target = IDX[rarity]
    let best = null
    let bestD = 99
    for (const t of tiers) {
      const d = Math.abs(IDX[t] - target)
      if (d < bestD || (d === bestD && IDX[t] < IDX[best])) { best = t; bestD = d }
    }
    return best
  }

  /* 把基础概率映射到池子里实际存在的稀有度上，
     并叠加卡包加成。返回 {稀有度: 权重}，外加 min 保底信息。 */
  function effectiveWeights(level, pack) {
    const base = odds(level)
    const tiers = poolTiers(packPool(pack))
    const out = {}
    for (const r of ORDER) out[r] = 0
    for (const r of ORDER) {
      let w = base[r]
      if (pack.boost && pack.boost[r]) w *= pack.boost[r]
      out[nearestTier(r, tiers)] += w
    }
    return out
  }

  function effectiveOdds(level, pack) {
    const w = effectiveWeights(level, pack)
    let sum = 0
    for (const r of ORDER) sum += w[r]
    const out = {}
    for (const r of ORDER) out[r] = sum ? (w[r] / sum) * 100 : 0
    return out
  }

  // 展示用概率：把「最后一张保底」也算进去，避免报出实际不会出现的档位
  function packOdds(level, pack) {
    const natural = effectiveOdds(level, pack)
    if (!pack.minRarity) return natural
    const minIdx = IDX[pack.minRarity]
    const w = effectiveWeights(level, pack)
    const guar = {}
    for (const r of ORDER) guar[r] = 0
    let upSum = 0
    for (const r of ORDER) {
      if (IDX[r] >= minIdx) guar[r] += w[r]
      else upSum += w[r]
    }
    const target = ORDER.find((r) => IDX[r] >= minIdx && w[r] > 0)
    if (target) guar[target] += upSum
    let total = 0
    for (const r of ORDER) total += guar[r]
    const n = Math.max(1, pack.count)
    const out = {}
    for (const r of ORDER) {
      const g = total ? (guar[r] / total) * 100 : 0
      out[r] = (natural[r] * (n - 1) + g) / n
    }
    return out
  }

  function rollTier(weights) {
    let total = 0
    for (const r of ORDER) total += weights[r] || 0
    if (!total) return null
    let x = Math.random() * total
    for (const r of ORDER) {
      const w = weights[r] || 0
      if (w <= 0) continue
      x -= w
      if (x <= 0) return r
    }
    for (let i = ORDER.length - 1; i >= 0; i--) if (weights[ORDER[i]] > 0) return ORDER[i]
    return null
  }

  // 保底是把低稀有度往上抬，不挤掉本来就可能出的高档
  function upgradeTier(tier, minIdx, weights) {
    if (minIdx <= 0) return tier
    if (tier && IDX[tier] >= minIdx) return tier
    for (const r of ORDER) if (IDX[r] >= minIdx && weights[r] > 0) return r
    return tier
  }

  function pickCard(pool, rarity) {
    const list = pool.filter((c) => c.rarity === rarity)
    const src = list.length ? list : pool
    return src[Math.floor(Math.random() * src.length)]
  }

  function grantPack(state, id, n) {
    state.packs[id] = (state.packs[id] || 0) + (n || 1)
  }

  function draw(state, packId, now) {
    normalize(state)
    const pack = PACK_BY_ID[packId]
    if (!pack) throw new Error('没有这个卡包')
    if (state.level < (pack.unlockLevel || 1)) {
      throw new Error('收藏等级 Lv.' + pack.unlockLevel + ' 解锁')
    }

    let daily = null
    if (pack.daily) {
      const today = todayKey(now)
      if (state.daily.date === today) throw new Error('今天的免费包已经领过了')
      const streak = state.daily.date === yesterdayKey(now) ? state.daily.streak + 1 : 1
      state.daily.date = today
      state.daily.streak = streak
      state.dust += DAILY_DUST
      daily = { streak, dust: DAILY_DUST }
    } else if ((state.packs[packId] || 0) > 0) {
      state.packs[packId] -= 1
    } else {
      if (state.dust < pack.price) {
        throw new Error('星屑不够，还差 ' + (pack.price - state.dust))
      }
      state.dust -= pack.price
      state.spent += pack.price
    }

    const pool = packPool(pack)
    if (!pool.length) throw new Error('卡包池子为空')
    const weights = effectiveWeights(state.level, pack)
    const results = []
    let maxSSR = 0

    for (let i = 0; i < pack.count; i++) {
      const guaranteed = i === pack.count - 1 && pack.minRarity
      let minIdx = guaranteed ? IDX[pack.minRarity] : 0
      const since = state.pulls.since
      if (since.UR >= PITY.UR - 1) minIdx = Math.max(minIdx, IDX.UR)
      else if (since.SSR >= PITY.SSR - 1) minIdx = Math.max(minIdx, IDX.SSR)
      else if (since.SR >= PITY.SR - 1) minIdx = Math.max(minIdx, IDX.SR)

      const tier = upgradeTier(rollTier(weights), minIdx, weights)
      const card = pickCard(pool, tier)
      const rarity = card.rarity
      const t = IDX[rarity]

      state.pulls.byRarity[rarity] = (state.pulls.byRarity[rarity] || 0) + 1
      state.pulls.total += 1
      state.pulls.since.SR = t >= 2 ? 0 : state.pulls.since.SR + 1
      state.pulls.since.SSR = t >= 3 ? 0 : state.pulls.since.SSR + 1
      state.pulls.since.UR = t >= 4 ? 0 : state.pulls.since.UR + 1

      const isNew = !state.owned[card.id]
      state.owned[card.id] = (state.owned[card.id] || 0) + 1
      let refund = 0
      if (!isNew) {
        refund = REFUND[rarity] || 0
        state.dust += refund
      }
      if (t >= 3) maxSSR += 1

      results.push({ card, rarity, isNew, refund })
    }

    if (maxSSR > state.pulls.maxSSR) state.pulls.maxSSR = maxSSR
    if (pack.count >= 10) state.pulls.ten += 1

    // 经验与升级
    let xpGained = 0
    for (const r of results) {
      xpGained += XP_BY_RARITY[r.rarity] + (r.isNew ? XP_NEW_BONUS : 0)
    }
    const levelUps = []
    state.xp += xpGained
    while (state.level < MAX_LEVEL && state.xp >= levelNeed(state.level)) {
      state.xp -= levelNeed(state.level)
      state.level += 1
      const dust = 40 + state.level * 10
      state.dust += dust
      let packReward = null
      if (state.level % 5 === 0) {
        grantPack(state, 'normal', 1)
        packReward = 'normal'
      }
      levelUps.push({ level: state.level, dust, pack: packReward })
    }
    if (state.level >= MAX_LEVEL) state.xp = Math.min(state.xp, levelNeed(MAX_LEVEL))

    const logEntry = {
      packId: pack.id,
      at: now ? now.getTime() : Date.now(),
      results: results.map((r) => ({ id: r.card.id, rarity: r.rarity, isNew: r.isNew }))
    }
    state.log.unshift(logEntry)
    if (state.log.length > 40) state.log.length = 40

    const unlocked = checkAchievements(state)

    return { pack, results, xpGained, levelUps, achievements: unlocked, daily, logEntry }
  }

  function stats(state) {
    normalize(state)
    const owned = state.owned
    const byRarity = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 }
    const games = {}
    const tags = {}
    const artists = {}
    let uniq = 0

    for (const c of CARDS) {
      for (const g of c.games) {
        if (!games[g]) games[g] = { total: 0, own: 0, complete: false }
        games[g].total += 1
      }
      for (const t of c.tags || []) {
        if (!tags[t]) tags[t] = { total: 0, own: 0, complete: false }
        tags[t].total += 1
      }
      if (!artists[c.artist]) artists[c.artist] = { total: 0, own: 0 }
      artists[c.artist].total += 1

      const n = owned[c.id] || 0
      if (n > 0) {
        uniq += 1
        byRarity[c.rarity] += 1
        for (const g of c.games) games[g].own += 1
        for (const t of c.tags || []) tags[t].own += 1
        artists[c.artist].own += 1
      }
    }

    let raritiesOwned = 0
    let gamesOwned = 0
    for (const r of ORDER) if (byRarity[r] > 0) raritiesOwned += 1
    for (const g of Object.keys(games)) {
      games[g].complete = games[g].own >= games[g].total
      if (games[g].own > 0) gamesOwned += 1
    }
    for (const t of Object.keys(tags)) tags[t].complete = tags[t].own >= tags[t].total

    return {
      uniq,
      totalCards: CARDS.length,
      byRarity,
      games,
      tags,
      artists,
      raritiesOwned,
      gamesOwned,
      pulls: state.pulls,
      level: state.level,
      xp: state.xp,
      streak: state.daily.streak,
      dustSpent: state.spent,
      owned
    }
  }

  function checkAchievements(state) {
    const s = stats(state)
    const out = []
    for (const a of ACHIEVEMENTS) {
      if (state.achievements[a.id]) continue
      if (!a.check(s, state)) continue
      state.achievements[a.id] = Date.now()
      if (a.reward && a.reward.dust) state.dust += a.reward.dust
      if (a.reward && a.reward.packs) {
        for (const [packId, n] of a.reward.packs) grantPack(state, packId, n)
      }
      out.push(a)
    }
    return out
  }

  function gameReward(state, game) {
    const s = stats(state)
    const g = s.games[game]
    if (!g || g.total < 3) return null
    return {
      dust: 100 + g.total * 30,
      packs: g.total >= 15 ? [['legend', 1]] : [['normal', 1]]
    }
  }

  function claimGameReward(state, game) {
    normalize(state)
    const s = stats(state)
    const g = s.games[game]
    if (!g || !g.complete) throw new Error('这个音游还没集齐')
    if (g.total < 3) throw new Error('这个音游只有一张卡，不单独发奖励')
    if (state.gameRewards[game]) throw new Error('这个奖励已经领过了')
    const reward = gameReward(state, game)
    state.gameRewards[game] = Date.now()
    state.dust += reward.dust
    for (const [packId, n] of reward.packs) grantPack(state, packId, n)
    return reward
  }

  function xpForNext(state) {
    return state.level >= MAX_LEVEL ? 0 : levelNeed(state.level)
  }

  function refundOf(rarity) {
    return REFUND[rarity] || 0
  }

  function exportSave(state) {
    return JSON.stringify(state)
  }

  function importSave(text) {
    const s = JSON.parse(text)
    if (!s || typeof s !== 'object' || s.v !== 1) throw new Error('存档格式不对')
    return normalize(s)
  }

  function reset() {
    return defaultState()
  }

  root.GachaGame = {
    SAVE_KEY,
    MAX_LEVEL,
    PITY,
    ORDER,
    cardById: (id) => CARD_BY_ID[id],
    packById: (id) => PACK_BY_ID[id],
    packPool,
    poolTiers,
    effectiveOdds,
    packOdds,
    defaultState,
    load,
    save,
    draw,
    stats,
    checkAchievements,
    claimGameReward,
    gameReward,
    levelNeed,
    xpForNext,
    refundOf,
    odds,
    exportSave,
    importSave,
    reset,
    todayKey
  }
})(typeof window !== 'undefined' ? window : globalThis)
