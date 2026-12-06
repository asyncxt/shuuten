/* Gametest01 · 静态数据
   角色、道具、敌人、抽卡池都写在这里，改数值不用碰界面代码。 */
;(function (root) {
  'use strict'

  const MAX_LEVEL = 60

  // 角色：base 是 1 级数值，growth 是每升 1 级的增量。
  // unlockLevel 是需要的玩家等级；抽卡也能提前解锁。
  const CHARACTERS = [
    {
      id: 'hikari',
      name: '光',
      en: 'Hikari',
      icon: '☀️',
      color: '#f6c96b',
      unlockLevel: 1,
      desc: '以光为名的少女。攻守均衡，能靠圣光把血线拉回来。',
      base: { hp: 140, atk: 16, def: 8, spd: 10, crit: 5 },
      growth: { hp: 14, atk: 1.8, def: 0.9, spd: 0.35, crit: 0.2 },
      skill: {
        name: '圣光庇护', cd: 3, kind: 'heal', mult: 1.4, healPct: 0.08,
        desc: '造成 140% 攻击伤害，并恢复自身 8% 最大生命。'
      }
    },
    {
      id: 'tairitsu',
      name: '対立',
      en: 'Tairitsu',
      icon: '🌑',
      color: '#b083ff',
      unlockLevel: 3,
      desc: '与光相对的存在。血量偏低，但每一刀都很重。',
      base: { hp: 115, atk: 24, def: 6, spd: 12, crit: 10 },
      growth: { hp: 10, atk: 2.8, def: 0.7, spd: 0.4, crit: 0.3 },
      skill: {
        name: '叛逆之刃', cd: 3, kind: 'reckless', mult: 2.2, selfPct: 0.04,
        desc: '造成 220% 攻击伤害，代价是自身失去 4% 最大生命。'
      }
    },
    {
      id: 'saya',
      name: 'サヤ',
      en: 'Saya',
      icon: '🪞',
      color: '#63d3ff',
      unlockLevel: 6,
      desc: '像玻璃一样锋利。速度极快，暴击是她最擅长的语言。',
      base: { hp: 125, atk: 19, def: 7, spd: 15, crit: 14 },
      growth: { hp: 11, atk: 2.1, def: 0.75, spd: 0.5, crit: 0.35 },
      skill: {
        name: '镜花碎影', cd: 2, kind: 'critbuff', mult: 1.7, critUp: 25,
        desc: '造成 170% 伤害，这一击暴击率额外 +25%。'
      }
    },
    {
      id: 'lagrange',
      name: 'ラグランジュ',
      en: 'Lagrange',
      icon: '🌀',
      color: '#8fa2ff',
      unlockLevel: 10,
      desc: '引力的化身。慢，但厚重得让人打不动。',
      base: { hp: 165, atk: 21, def: 13, spd: 6, crit: 6 },
      growth: { hp: 16, atk: 2.2, def: 1.4, spd: 0.2, crit: 0.2 },
      skill: {
        name: '引力坍缩', cd: 3, kind: 'pierce', mult: 1.9, pierce: 0.4,
        desc: '造成 190% 伤害，并无视目标 40% 防御。'
      }
    },
    {
      id: 'maya',
      name: 'マヤ',
      en: 'Maya',
      icon: '✨',
      color: '#ff8fd0',
      unlockLevel: 15,
      desc: '星尘里的舞者。三段连击，越到后期越可怕。',
      base: { hp: 150, atk: 23, def: 10, spd: 11, crit: 12 },
      growth: { hp: 13, atk: 2.5, def: 1.0, spd: 0.4, crit: 0.3 },
      skill: {
        name: '星屑暴雨', cd: 3, kind: 'multi', mult: 0.6, hits: 3,
        desc: '连续 3 段 60% 伤害，每段独立判定暴击。'
      }
    }
  ]

  // 道具：stat 类会永久加在所有角色身上；levelUp 加玩家等级；ticket 直接换券。
  const ITEMS = [
    { id: 'atk_tonic', name: '力量药剂', icon: '🧪', price: 120, stat: 'atk', amount: 2, desc: '全体角色 ATK +2' },
    { id: 'life_elixir', name: '生命圣水', icon: '🧴', price: 120, stat: 'hp', amount: 25, desc: '全体角色 HP +25' },
    { id: 'guard_rune', name: '守护符文', icon: '🛡️', price: 120, stat: 'def', amount: 2, desc: '全体角色 DEF +2' },
    { id: 'swift_feather', name: '疾风之羽', icon: '🪶', price: 150, stat: 'spd', amount: 1, desc: '全体角色 SPD +1' },
    { id: 'crit_seal', name: '暴击印章', icon: '🎯', price: 200, stat: 'crit', amount: 1, desc: '全体角色 CRIT +1%' },
    { id: 'level_card', name: '进阶卡', icon: '📈', price: 600, levelUp: true, desc: '玩家等级 +1，全体属性随之成长' },
    { id: 'ticket', name: '抽卡券', icon: '🎟️', price: 100, ticket: 1, desc: '使用后获得 1 张抽卡券' }
  ]

  // 三个挑战目标：等级会跟着通关次数一起涨（tier 从 0 开始）。
  const MONSTERS = [
    {
      id: 'echo',
      name: '残响余音',
      icon: '👻',
      desc: '低级的回响，适合试刀。',
      base: { hp: 90, atk: 9, def: 2, spd: 8 },
      growth: { hp: 45, atk: 1.6, def: 0.8, spd: 0.3 },
      reward: { coins: 50, coinsPerTier: 25, exp: 25, expPerTier: 8, ticketPct: 0.2, itemPct: 0.25 }
    },
    {
      id: 'sentinel',
      name: '结晶守卫',
      icon: '💠',
      desc: '披着结晶外壳，皮糙肉厚。',
      base: { hp: 130, atk: 11, def: 5, spd: 9 },
      growth: { hp: 60, atk: 2.0, def: 1.0, spd: 0.4 },
      reward: { coins: 80, coinsPerTier: 35, exp: 40, expPerTier: 12, ticketPct: 0.3, itemPct: 0.4 }
    },
    {
      id: 'collapse',
      name: '崩坏之影',
      icon: '🌌',
      desc: '最难的那一个，奖励也最好。',
      base: { hp: 190, atk: 14, def: 7, spd: 11 },
      growth: { hp: 80, atk: 2.6, def: 1.2, spd: 0.5 },
      reward: { coins: 120, coinsPerTier: 50, exp: 60, expPerTier: 18, ticketPct: 0.45, itemPct: 0.55 }
    }
  ]

  // 抽卡：角色 6%，其余按权重分。
  const GACHA = {
    charPct: 6,
    coinsPct: 24,
    ticketPct: 10,
    itemPct: 60,
    itemWeights: { level_card: 5, atk_tonic: 8, life_elixir: 8, guard_rune: 8, swift_feather: 8, crit_seal: 8 },
    cooldownBanner: 10
  }

  const SAVE_KEY = 'gametest01.save.v1'

  const DATA = { MAX_LEVEL, CHARACTERS, ITEMS, MONSTERS, GACHA, SAVE_KEY }
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA
  root.GameData = DATA
})(typeof window !== 'undefined' ? window : globalThis)
