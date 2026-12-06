/* Gametest01 · 游戏逻辑（纯数据变换，不碰 DOM，方便单独测） */
;(function (root) {
  'use strict'

  const D = root.GameData
  const MAX_LEVEL = D.MAX_LEVEL

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

  function charById(id) {
    return D.CHARACTERS.find((c) => c.id === id)
  }

  function itemById(id) {
    return D.ITEMS.find((i) => i.id === id)
  }

  function needExp(level) {
    return 100 + (level - 1) * 40
  }

  function newState() {
    return {
      version: 1,
      player: { name: '玩家', level: 1, exp: 0, coins: 300, tickets: 2 },
      selected: 'hikari',
      extra: [],
      bonus: { hp: 0, atk: 0, def: 0, spd: 0, crit: 0 },
      inventory: {},
      tier: 0,
      stats: { pulls: 0, wins: 0, losses: 0 }
    }
  }

  function isUnlocked(state, id) {
    const c = charById(id)
    if (!c) return false
    return state.player.level >= c.unlockLevel || state.extra.indexOf(id) >= 0
  }

  function unlockedIds(state, level) {
    const lv = level == null ? state.player.level : level
    return D.CHARACTERS.filter((c) => lv >= c.unlockLevel || state.extra.indexOf(c.id) >= 0)
      .map((c) => c.id)
  }

  // 当前属性 = 基础 + 成长 × (等级-1) + 道具加成
  function statsOf(state, id) {
    const c = charById(id)
    const lv = state.player.level
    const b = state.bonus
    return {
      hp: Math.round(c.base.hp + c.growth.hp * (lv - 1) + b.hp),
      atk: Math.round(c.base.atk + c.growth.atk * (lv - 1) + b.atk),
      def: Math.round(c.base.def + c.growth.def * (lv - 1) + b.def),
      spd: Math.round(c.base.spd + c.growth.spd * (lv - 1) + b.spd),
      crit: +(c.base.crit + c.growth.crit * (lv - 1) + b.crit).toFixed(1)
    }
  }

  function addExp(state, amount) {
    const before = unlockedIds(state)
    state.player.exp += amount
    let leveled = 0
    while (state.player.level < MAX_LEVEL && state.player.exp >= needExp(state.player.level)) {
      state.player.exp -= needExp(state.player.level)
      state.player.level += 1
      leveled += 1
    }
    if (state.player.level >= MAX_LEVEL) state.player.exp = 0
    const after = unlockedIds(state)
    return { leveled, unlocks: after.filter((id) => before.indexOf(id) < 0) }
  }

  function buy(state, itemId) {
    const item = itemById(itemId)
    if (!item) return { ok: false, msg: '没有这个道具' }
    if (state.player.coins < item.price) return { ok: false, msg: '金币不够' }
    state.player.coins -= item.price
    state.inventory[itemId] = (state.inventory[itemId] || 0) + 1
    return { ok: true, item }
  }

  function useItem(state, itemId) {
    const item = itemById(itemId)
    if (!item) return { ok: false, msg: '没有这个道具' }
    if (!state.inventory[itemId]) return { ok: false, msg: '背包里没有' }

    let result = { ok: true, item }
    if (item.ticket) {
      state.player.tickets += item.ticket
      result.msg = `获得 ${item.ticket} 张抽卡券`
    } else if (item.levelUp) {
      const r = addExp(state, needExp(state.player.level))
      result.msg = '玩家升到 Lv.' + state.player.level
      result.leveled = r.leveled
      result.unlocks = r.unlocks
    } else if (item.stat) {
      state.bonus[item.stat] += item.amount
      result.msg = item.desc
    }
    state.inventory[itemId] -= 1
    if (state.inventory[itemId] <= 0) delete state.inventory[itemId]
    return result
  }

  function rollHit(atk, def, crit, mult, pierce) {
    const isCrit = Math.random() * 100 < crit
    let dmg = atk * mult - def * (1 - (pierce || 0)) * 0.6
    dmg *= 0.92 + Math.random() * 0.16
    if (isCrit) dmg *= 1.6
    return { dmg: Math.max(1, Math.round(dmg)), crit: isCrit }
  }

  function weightedItem() {
    const table = D.GACHA.itemWeights
    const ids = Object.keys(table)
    let total = 0
    for (const id of ids) total += table[id]
    let r = Math.random() * total
    for (const id of ids) {
      r -= table[id]
      if (r <= 0) return id
    }
    return ids[ids.length - 1]
  }

  function rollOne(state) {
    const g = D.GACHA
    const r = Math.random() * 100

    if (r < g.charPct) {
      const locked = D.CHARACTERS.filter((c) => !isUnlocked(state, c.id))
      if (locked.length) {
        const c = pick(locked)
        if (state.extra.indexOf(c.id) < 0) state.extra.push(c.id)
        return { kind: 'char', charId: c.id, isNew: true }
      }
      const owned = pick(D.CHARACTERS).id
      state.player.coins += 150
      state.player.tickets += 1
      return { kind: 'dupe', charId: owned, isNew: false }
    }

    if (r < g.charPct + g.coinsPct) {
      const amount = 60 + Math.floor(Math.random() * 81)
      state.player.coins += amount
      return { kind: 'coins', amount }
    }

    if (r < g.charPct + g.coinsPct + g.ticketPct) {
      state.player.tickets += 1
      return { kind: 'ticket', amount: 1 }
    }

    const itemId = weightedItem()
    state.inventory[itemId] = (state.inventory[itemId] || 0) + 1
    return { kind: 'item', itemId, amount: 1 }
  }

  // 一次抽 times 次，消耗 times 张券
  function pull(state, times) {
    if (state.player.tickets < times) return { ok: false, msg: '抽卡券不够' }
    state.player.tickets -= times
    state.stats.pulls += times
    const results = []
    for (let i = 0; i < times; i++) results.push(rollOne(state))
    return { ok: true, results }
  }

  function monsterLevel(state) {
    return state.tier + 1
  }

  function monsterStats(state, idx) {
    const m = D.MONSTERS[idx]
    const t = state.tier
    return {
      level: t + 1,
      name: m.name,
      hp: Math.round(m.base.hp + m.growth.hp * t),
      atk: Math.round(m.base.atk + m.growth.atk * t),
      def: Math.round(m.base.def + m.growth.def * t),
      spd: Math.round(m.base.spd + m.growth.spd * t)
    }
  }

  function monsterRewardPreview(state, idx) {
    const m = D.MONSTERS[idx]
    const t = state.tier
    return {
      coins: m.reward.coins + m.reward.coinsPerTier * t,
      exp: m.reward.exp + m.reward.expPerTier * t,
      ticketPct: Math.round(m.reward.ticketPct * 100),
      itemPct: Math.round(m.reward.itemPct * 100)
    }
  }

  function simulateBattle(state, charId, monsterIdx) {
    const c = charById(charId)
    const cs = statsOf(state, charId)
    const ms = monsterStats(state, monsterIdx)
    const m = D.MONSTERS[monsterIdx]
    const skill = c.skill
    const log = []
    const hps = []
    const say = (msg) => {
      log.push(msg)
      hps.push([Math.max(0, php), Math.max(0, mhp)])
    }

    let php = cs.hp
    let mhp = ms.hp
    let turn = 0

    say(`⚔️ ${c.name} vs ${m.name}（Lv.${ms.level}）`)

    while (php > 0 && mhp > 0 && turn < 40) {
      turn += 1
      const order = cs.spd >= ms.spd ? ['p', 'm'] : ['m', 'p']

      for (const side of order) {
        if (php <= 0 || mhp <= 0) break

        if (side === 'p') {
          const useSkill = turn % skill.cd === 0
          if (useSkill) {
            let dmg = 0
            let crits = 0
            if (skill.kind === 'multi') {
              for (let i = 0; i < skill.hits; i++) {
                const r = rollHit(cs.atk, ms.def, cs.crit, skill.mult, 0)
                dmg += r.dmg
                if (r.crit) crits += 1
              }
            } else {
              const r = rollHit(cs.atk, ms.def, cs.crit + (skill.critUp || 0), skill.mult, skill.pierce || 0)
              dmg = r.dmg
              if (r.crit) crits = 1
            }
            mhp -= dmg

            let extra = ''
            if (skill.kind === 'heal') {
              const heal = Math.max(1, Math.round(cs.hp * skill.healPct))
              php = Math.min(cs.hp, php + heal)
              extra = `，回复 ${heal} 生命`
            }
            if (skill.kind === 'reckless') {
              const cost = Math.max(1, Math.round(cs.hp * skill.selfPct))
              php = Math.max(1, php - cost)
              extra = `，自身失去 ${cost} 生命`
            }
            say(`${c.name} 使用「${skill.name}」，造成 ${dmg} 伤害${extra}${crits ? '（暴击）' : ''}`)
          } else {
            const r = rollHit(cs.atk, ms.def, cs.crit, 1, 0)
            mhp -= r.dmg
            say(`${c.name} 攻击，造成 ${r.dmg} 伤害${r.crit ? '（暴击）' : ''}`)
          }
        } else {
          const heavy = turn % 4 === 0
          const r = rollHit(ms.atk, cs.def, 5, heavy ? 1.5 : 1, 0)
          php -= r.dmg
          say(heavy
            ? `${m.name} 蓄力一击，造成 ${r.dmg} 伤害${r.crit ? '（暴击）' : ''}`
            : `${m.name} 攻击，造成 ${r.dmg} 伤害${r.crit ? '（暴击）' : ''}`)
        }
      }
    }

    const win = mhp <= 0
    if (win) say(`🎉 ${m.name} 倒下了！`)
    else if (turn >= 40) say('⏱️ 缠斗太久，挑战超时。')
    else say('💀 你的角色倒下了……')

    return {
      win,
      turns: turn,
      log,
      hps,
      charId,
      monsterIdx,
      playerHp: Math.max(0, php),
      playerMaxHp: cs.hp,
      enemyHp: Math.max(0, mhp),
      enemyMaxHp: ms.hp,
      enemyLevel: ms.level
    }
  }

  // 结算：胜利才给奖励并把下一轮的怪等级 +1
  function applyBattleResult(state, res) {
    if (!res.win) {
      state.stats.losses += 1
      return null
    }

    const m = D.MONSTERS[res.monsterIdx]
    const t = state.tier
    const coins = m.reward.coins + m.reward.coinsPerTier * t
    const exp = m.reward.exp + m.reward.expPerTier * t
    const gotTicket = Math.random() < m.reward.ticketPct
    const gotItem = Math.random() < m.reward.itemPct
    let itemId = null

    state.player.coins += coins
    const lv = addExp(state, exp)
    if (gotTicket) state.player.tickets += 1
    if (gotItem) {
      const pool = D.ITEMS.filter((i) => !i.ticket).map((i) => i.id)
      itemId = pick(pool)
      state.inventory[itemId] = (state.inventory[itemId] || 0) + 1
    }

    state.tier += 1
    state.stats.wins += 1

    return {
      coins,
      exp,
      ticket: gotTicket,
      itemId,
      level: state.player.level,
      leveled: lv.leveled,
      unlocks: lv.unlocks
    }
  }

  const API = {
    MAX_LEVEL, needExp, newState, charById, itemById, isUnlocked, unlockedIds,
    statsOf, addExp, buy, useItem, pull, monsterLevel, monsterStats,
    monsterRewardPreview, simulateBattle, applyBattleResult, rollHit
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = API
  root.GameLogic = API
})(typeof window !== 'undefined' ? window : globalThis)
