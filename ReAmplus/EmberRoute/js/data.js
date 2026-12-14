;(function (root) {
  'use strict'

  const SAVE_KEY = 'reamplus.emberroute.run.v1'
  const META_KEY = 'reamplus.emberroute.meta.v1'

  const KITS = [
    {
      id: 'pilgrim', name: '拾火者', mark: '火', maxHp: 78,
      subtitle: '均衡与恢复', unlock: '初始可用',
      desc: '稳健的攻防节奏。每场战斗后恢复生命，适合第一次踏上路途。',
      deck: ['strike', 'strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle'],
      relic: 'emberHeart'
    },
    {
      id: 'blade', name: '镜刃', mark: '刃', maxHp: 70,
      subtitle: '零费与连击', unlock: '击败第一幕首领「铸钟者」',
      desc: '用频繁的小额攻击放大力量与遗物收益，攻防窗口更紧。',
      deck: ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'twinStrike', 'quickJab'],
      relic: 'pocketKnife'
    },
    {
      id: 'occult', name: '燃星者', mark: '星', maxHp: 68,
      subtitle: '灼烧与爆发', unlock: '以任意道标完成一次旅途',
      desc: '生命较少，但灼烧会跨过格挡持续削减敌人，擅长延迟爆发。',
      deck: ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'ashNeedle', 'kindle'],
      relic: 'blackSalt'
    }
  ]

  const CARDS = [
    { id: 'strike', name: '烬击', type: 'attack', rarity: 'starter', cost: 1, damage: 6, up: { damage: 9 }, text: '造成 {damage} 点伤害。' },
    { id: 'guard', name: '持火', type: 'skill', rarity: 'starter', cost: 1, block: 5, up: { block: 8 }, text: '获得 {block} 点格挡。' },
    { id: 'kindle', name: '引燃', type: 'attack', rarity: 'starter', cost: 1, damage: 4, burn: 3, up: { damage: 6, burn: 4 }, text: '造成 {damage} 点伤害，施加 {burn} 层灼烧。' },

    { id: 'heavySlash', name: '裂地斩', type: 'attack', rarity: 'common', cost: 2, damage: 14, up: { damage: 19 }, text: '造成 {damage} 点伤害。' },
    { id: 'quickJab', name: '掠光', type: 'attack', rarity: 'common', cost: 0, damage: 3, up: { damage: 5 }, text: '造成 {damage} 点伤害。' },
    { id: 'deflect', name: '回火招架', type: 'attack', rarity: 'common', cost: 1, damage: 4, block: 5, up: { damage: 6, block: 7 }, text: '造成 {damage} 点伤害，获得 {block} 点格挡。' },
    { id: 'ashNeedle', name: '灰烬针', type: 'attack', rarity: 'common', cost: 1, damage: 4, burn: 3, up: { damage: 6, burn: 4 }, text: '造成 {damage} 点伤害，施加 {burn} 层灼烧。' },
    { id: 'maneuver', name: '迂回', type: 'skill', rarity: 'common', cost: 1, block: 5, draw: 1, up: { block: 7, draw: 1 }, text: '获得 {block} 点格挡，抽 {draw} 张牌。' },
    { id: 'meditate', name: '静心', type: 'skill', rarity: 'common', cost: 1, draw: 2, up: { cost: 0, draw: 2 }, text: '抽 {draw} 张牌。' },
    { id: 'sweep', name: '横扫', type: 'attack', rarity: 'common', cost: 1, damage: 7, weak: 1, up: { damage: 9, weak: 2 }, text: '造成 {damage} 点伤害，施加 {weak} 回合虚弱。' },

    { id: 'twinStrike', name: '双星', type: 'attack', rarity: 'uncommon', cost: 0, damage: 3, hits: 2, up: { damage: 4, hits: 2 }, text: '造成 {hits} 次 {damage} 点伤害。' },
    { id: 'flurry', name: '流萤连舞', type: 'attack', rarity: 'uncommon', cost: 2, damage: 5, hits: 3, up: { damage: 7, hits: 3 }, text: '造成 {hits} 次 {damage} 点伤害。' },
    { id: 'bastion', name: '垒火成墙', type: 'skill', rarity: 'uncommon', cost: 2, block: 13, up: { block: 17 }, text: '获得 {block} 点格挡。' },
    { id: 'siphon', name: '汲取', type: 'attack', rarity: 'uncommon', cost: 1, damage: 5, heal: 3, up: { damage: 7, heal: 4 }, text: '造成 {damage} 点伤害，恢复 {heal} 点生命。' },
    { id: 'dazzle', name: '眩目', type: 'attack', rarity: 'uncommon', cost: 1, damage: 6, vulnerable: 2, up: { damage: 9, vulnerable: 2 }, text: '造成 {damage} 点伤害，施加 {vulnerable} 回合易伤。' },
    { id: 'battleTrance', name: '心无旁骛', type: 'power', rarity: 'uncommon', cost: 1, drawPerTurn: 1, exhaust: true, up: { cost: 0, drawPerTurn: 1, exhaust: true }, text: '每回合多抽 {drawPerTurn} 张牌。消耗。' },
    { id: 'ironSkin', name: '铁皮', type: 'power', rarity: 'uncommon', cost: 1, blockPerTurn: 2, exhaust: true, up: { blockPerTurn: 3, exhaust: true }, text: '每回合开始获得 {blockPerTurn} 点格挡。消耗。' },
    { id: 'adrenaline', name: '心火激增', type: 'skill', rarity: 'uncommon', cost: 0, energy: 1, draw: 1, exhaust: true, up: { energy: 2, draw: 1, exhaust: true }, text: '获得 {energy} 点能量，抽 {draw} 张牌。消耗。' },
    { id: 'bloodRite', name: '血之仪', type: 'skill', rarity: 'uncommon', cost: 0, selfDamage: 3, energy: 1, draw: 2, exhaust: true, up: { selfDamage: 2, energy: 1, draw: 3, exhaust: true }, text: '失去 {selfDamage} 点生命，获得 {energy} 点能量，抽 {draw} 张牌。消耗。' },
    { id: 'execution', name: '终末裁定', type: 'attack', rarity: 'uncommon', cost: 1, damage: 7, executeBonus: 8, up: { damage: 10, executeBonus: 10 }, text: '造成 {damage} 点伤害；敌人生命不高于一半时，额外造成 {executeBonus} 点。' },
    { id: 'riposte', name: '棘甲', type: 'skill', rarity: 'uncommon', cost: 1, block: 7, thorns: 3, up: { block: 10, thorns: 4 }, text: '获得 {block} 点格挡与 {thorns} 层荆棘。' },
    { id: 'emberStorm', name: '余烬风暴', type: 'attack', rarity: 'uncommon', cost: 2, damage: 8, burn: 5, up: { damage: 11, burn: 7 }, text: '造成 {damage} 点伤害，施加 {burn} 层灼烧。' },

    { id: 'meteor', name: '坠星', type: 'attack', rarity: 'rare', cost: 3, damage: 30, burn: 4, up: { damage: 40, burn: 5 }, text: '造成 {damage} 点伤害，施加 {burn} 层灼烧。' },
    { id: 'phoenixForm', name: '不死鸟姿态', type: 'power', rarity: 'rare', cost: 2, strength: 2, blockPerTurn: 2, exhaust: true, up: { strength: 3, blockPerTurn: 3, exhaust: true }, text: '获得 {strength} 点力量，每回合获得 {blockPerTurn} 点格挡。消耗。' },
    { id: 'timeglass', name: '倒转时沙', type: 'skill', rarity: 'rare', cost: 1, energy: 2, draw: 2, exhaust: true, up: { cost: 0, energy: 2, draw: 2, exhaust: true }, text: '获得 {energy} 点能量，抽 {draw} 张牌。消耗。' },
    { id: 'starfall', name: '群星坠落', type: 'attack', rarity: 'rare', cost: 2, damage: 10, hits: 2, vulnerable: 2, up: { damage: 12, hits: 2, vulnerable: 3 }, text: '造成 {hits} 次 {damage} 点伤害，施加 {vulnerable} 回合易伤。' },
    { id: 'renewal', name: '重燃', type: 'skill', rarity: 'rare', cost: 1, heal: 8, exhaust: true, up: { heal: 12, exhaust: true }, text: '恢复 {heal} 点生命。消耗。' },
    { id: 'masterwork', name: '完美技艺', type: 'attack', rarity: 'rare', cost: 2, damage: 18, skillBonus: 10, up: { damage: 22, skillBonus: 14 }, text: '造成 {damage} 点伤害；若上一张是技能牌，额外造成 {skillBonus} 点。' },

    { id: 'doubt', name: '迟疑', type: 'curse', rarity: 'curse', cost: 99, unplayable: true, up: {}, text: '无法打出。它会占据抽牌位，可在商店移除。' }
  ]

  const RELICS = [
    { id: 'emberHeart', name: '余烬心', mark: '心', rarity: 'common', desc: '每场战斗胜利后恢复 5 点生命。' },
    { id: 'ironSeal', name: '铸铁印', mark: '印', rarity: 'common', desc: '每场战斗开始获得 7 点格挡。' },
    { id: 'whetstone', name: '磨锋石', mark: '锋', rarity: 'common', desc: '每场战斗打出的第一张攻击牌伤害 +4。' },
    { id: 'redThread', name: '三结绳', mark: '结', rarity: 'common', desc: '每打出 3 张牌，获得 3 点格挡。' },
    { id: 'coinPurse', name: '旅商钱袋', mark: '币', rarity: 'common', desc: '战斗获得的金币增加 25%。' },
    { id: 'hourglass', name: '四时沙漏', mark: '时', rarity: 'rare', desc: '每第 4 回合额外获得 1 点能量。' },
    { id: 'warmStone', name: '暖石', mark: '暖', rarity: 'common', desc: '休整时额外恢复 10 点生命。' },
    { id: 'blackSalt', name: '黑盐', mark: '盐', rarity: 'rare', desc: '敌人受到的灼烧伤害 +1。' },
    { id: 'glassFeather', name: '玻璃羽', mark: '羽', rarity: 'rare', desc: '每回合能量 +1；取得时最大生命 -8。' },
    { id: 'hunterMark', name: '猎人刻痕', mark: '猎', rarity: 'common', desc: '攻击生命全满的敌人时，每次伤害 +4。' },
    { id: 'phoenixAsh', name: '凤凰灰', mark: '生', rarity: 'rare', desc: '每场战斗一次，致命伤会改为恢复至 20% 最大生命。' },
    { id: 'dragonScale', name: '龙鳞', mark: '鳞', rarity: 'common', desc: '每次受到攻击，反弹 2 点伤害。' },
    { id: 'pocketKnife', name: '袖刃', mark: '刃', rarity: 'common', desc: '零费攻击牌每次伤害 +1。' },
    { id: 'bloodChalice', name: '血杯', mark: '杯', rarity: 'rare', desc: '战斗开始失去 3 点生命，首回合能量 +1。' },
    { id: 'frostKnot', name: '霜结', mark: '霜', rarity: 'common', desc: '每场战斗开始给予敌人 1 回合虚弱。' },
    { id: 'merchantScale', name: '商人天平', mark: '衡', rarity: 'common', desc: '商店价格降低 20%。' },
    { id: 'lantern', name: '广角灯', mark: '灯', rarity: 'common', desc: '战斗后的卡牌奖励多一个选项。' },
    { id: 'goldenSeed', name: '黄金种', mark: '种', rarity: 'common', desc: '取得时最大生命 +8，并恢复 8 点生命。' },
    { id: 'heavyDie', name: '沉骰', mark: '骰', rarity: 'rare', desc: '费用不低于 2 的攻击牌每次伤害 +2。' },
    { id: 'lastEmber', name: '最后火种', mark: '火', rarity: 'rare', desc: '生命低于 30% 时，你的攻击每次伤害 +3。' }
  ]

  const ENEMIES = [
    {
      id: 'gnawer', act: 0, kind: 'battle', name: '啃烛兽', mark: '兽', hp: 34,
      moves: {
        bite: { name: '啃咬', damage: 6 },
        guard: { name: '蜷身', block: 5, strength: 1 },
        frenzy: { name: '乱牙', damage: 4, hits: 2 }
      }, phases: [{ at: 1, pattern: ['bite', 'guard', 'bite', 'frenzy'] }]
    },
    {
      id: 'moth', act: 0, kind: 'battle', name: '灰翅蛾', mark: '蛾', hp: 29,
      moves: {
        dust: { name: '迷灰', damage: 5, weak: 1 },
        powder: { name: '鳞粉', weak: 2 },
        dive: { name: '俯冲', damage: 8 }
      }, phases: [{ at: 1, pattern: ['dust', 'powder', 'dive'] }]
    },
    {
      id: 'shell', act: 0, kind: 'battle', name: '锈壳', mark: '壳', hp: 43,
      moves: {
        ram: { name: '撞击', damage: 7 },
        curl: { name: '硬壳', block: 8 },
        crush: { name: '碾压', damage: 10 }
      }, phases: [{ at: 1, pattern: ['ram', 'curl', 'crush', 'ram'] }]
    },
    {
      id: 'bonePicker', act: 0, kind: 'battle', name: '拾骨人', mark: '骨', hp: 36,
      moves: {
        poke: { name: '骨刺', damage: 6 },
        sharpen: { name: '磨刃', strength: 2, block: 3 },
        fling: { name: '掷骨', damage: 4, hits: 2 }
      }, phases: [{ at: 1, pattern: ['poke', 'sharpen', 'fling', 'poke'] }]
    },
    {
      id: 'bellGuard', act: 0, kind: 'elite', name: '钟塔残卫', mark: '卫', hp: 72,
      moves: {
        strike: { name: '钟槌', damage: 9 },
        brace: { name: '列阵', block: 8, strength: 2 },
        sweep: { name: '横扫', damage: 6, hits: 2 },
        slam: { name: '鸣钟重击', damage: 16 }
      }, phases: [{ at: 1, pattern: ['strike', 'brace', 'sweep', 'slam'] }]
    },
    {
      id: 'bellMaker', act: 0, kind: 'boss', name: '铸钟者', mark: '钟', hp: 108,
      moves: {
        hammer: { name: '铸锤', damage: 10 },
        resonance: { name: '共振', damage: 6, vulnerable: 1 },
        forge: { name: '加固钟壳', block: 10, strength: 2 },
        peal: { name: '连钟', damage: 8, hits: 2 },
        toll: { name: '丧钟', damage: 19 },
        frenzy: { name: '碎钟齐鸣', damage: 6, hits: 3 }
      }, phases: [
        { at: 1, pattern: ['hammer', 'resonance', 'forge', 'peal'] },
        { at: 0.5, pattern: ['toll', 'frenzy', 'hammer', 'forge'] }
      ]
    },
    {
      id: 'dancer', act: 1, kind: 'battle', name: '刃舞者', mark: '舞', hp: 56,
      moves: {
        steps: { name: '三段舞步', damage: 5, hits: 3 },
        focus: { name: '凝神', strength: 2 },
        cut: { name: '终步', damage: 12 }
      }, phases: [{ at: 1, pattern: ['steps', 'focus', 'cut', 'steps'] }]
    },
    {
      id: 'binder', act: 1, kind: 'battle', name: '缚灵', mark: '缚', hp: 52,
      moves: {
        lash: { name: '灵鞭', damage: 8, weak: 1 },
        bind: { name: '缚身', vulnerable: 2 },
        rain: { name: '灵雨', damage: 7, hits: 2 }
      }, phases: [{ at: 1, pattern: ['lash', 'bind', 'rain', 'lash'] }]
    },
    {
      id: 'priest', act: 1, kind: 'battle', name: '无声祭司', mark: '祭', hp: 60,
      moves: {
        chant: { name: '无声祝祷', heal: 8, block: 5 },
        touch: { name: '冷触', damage: 9 },
        hymn: { name: '赞歌', strength: 2, block: 4 },
        judgement: { name: '裁断', damage: 12 }
      }, phases: [{ at: 1, pattern: ['touch', 'chant', 'hymn', 'judgement'] }]
    },
    {
      id: 'devourer', act: 1, kind: 'battle', name: '吞火兽', mark: '吞', hp: 66,
      moves: {
        bite: { name: '噬火', damage: 8, burn: 2 },
        swallow: { name: '吞咽', block: 8, strength: 1 },
        crush: { name: '焚颚', damage: 13 }
      }, phases: [{ at: 1, pattern: ['bite', 'swallow', 'crush', 'bite'] }]
    },
    {
      id: 'mirrorWarden', act: 1, kind: 'elite', name: '镜廊执法者', mark: '镜', hp: 110,
      moves: {
        twins: { name: '双镜斩', damage: 10, hits: 2 },
        expose: { name: '照见破绽', vulnerable: 2, block: 6 },
        cleave: { name: '断影', damage: 17 },
        polish: { name: '磨镜', strength: 3 }
      }, phases: [{ at: 1, pattern: ['twins', 'expose', 'cleave', 'polish'] }]
    },
    {
      id: 'mirror', act: 1, kind: 'boss', name: '千面镜', mark: '面', hp: 158,
      moves: {
        gaze: { name: '凝视', damage: 11 },
        reflection: { name: '迷雾倒影', weak: 2, block: 10 },
        shards: { name: '碎镜', damage: 7, hits: 2 },
        twinGaze: { name: '双重凝视', damage: 12, hits: 2 },
        focus: { name: '聚焦', strength: 3 },
        shatter: { name: '万镜崩解', damage: 23 }
      }, phases: [
        { at: 1, pattern: ['gaze', 'reflection', 'shards', 'gaze'] },
        { at: 0.5, pattern: ['twinGaze', 'focus', 'shatter', 'shards'] }
      ]
    },
    {
      id: 'hound', act: 2, kind: 'battle', name: '虚空猎犬', mark: '猎', hp: 80,
      moves: {
        pounce: { name: '猛扑', damage: 13 },
        howl: { name: '咆吼', strength: 2 },
        flurry: { name: '撕扯', damage: 7, hits: 2 },
        execute: { name: '锁喉', damage: 17 }
      }, phases: [{ at: 1, pattern: ['pounce', 'howl', 'flurry', 'execute'] }]
    },
    {
      id: 'pyre', act: 2, kind: 'battle', name: '祭火者', mark: '焰', hp: 74,
      moves: {
        brand: { name: '烙火', damage: 10, burn: 3 },
        veil: { name: '烟幕', block: 10, weak: 1 },
        pyre: { name: '火刑', damage: 17 },
        ignite: { name: '点燃', burn: 4 }
      }, phases: [{ at: 1, pattern: ['brand', 'veil', 'pyre', 'ignite'] }]
    },
    {
      id: 'giant', act: 2, kind: 'battle', name: '蹒跚巨像', mark: '像', hp: 98,
      moves: {
        step: { name: '踏地', damage: 18 },
        fortify: { name: '石肤', block: 12, strength: 2 },
        arms: { name: '双臂锤', damage: 10, hits: 2 }
      }, phases: [{ at: 1, pattern: ['step', 'fortify', 'arms', 'step'] }]
    },
    {
      id: 'eater', act: 2, kind: 'battle', name: '星噬者', mark: '噬', hp: 86,
      moves: {
        drain: { name: '噬星', damage: 12, heal: 6 },
        weaken: { name: '暗蚀', damage: 8, weak: 2 },
        devour: { name: '吞没', damage: 19 }
      }, phases: [{ at: 1, pattern: ['drain', 'weaken', 'devour', 'drain'] }]
    },
    {
      id: 'judge', act: 2, kind: 'elite', name: '灰烬审判官', mark: '审', hp: 146,
      moves: {
        sentences: { name: '双重判词', damage: 12, hits: 2 },
        expose: { name: '揭露', vulnerable: 2, damage: 8 },
        guard: { name: '灰袍', block: 15, strength: 3 },
        verdict: { name: '终审', damage: 25 }
      }, phases: [{ at: 1, pattern: ['sentences', 'expose', 'guard', 'verdict'] }]
    },
    {
      id: 'night', act: 2, kind: 'boss', name: '长夜化身', mark: '夜', hp: 218,
      moves: {
        touch: { name: '夜幕触碰', damage: 13 },
        smother: { name: '熄火', burn: 3, block: 12 },
        wings: { name: '夜翼', damage: 8, hits: 2 },
        gather: { name: '夜色汇聚', strength: 2 },
        twinTouch: { name: '双重夜触', damage: 15, hits: 2 },
        expose: { name: '无边暗弱', weak: 2, vulnerable: 1 },
        collapse: { name: '长夜倾覆', damage: 25 },
        shelter: { name: '暗幕', block: 18, strength: 2 },
        talons: { name: '终夜之爪', damage: 10, hits: 3 },
        ending: { name: '万物俱寂', damage: 31 },
        lastFire: { name: '扑灭余火', damage: 12, burn: 4 }
      }, phases: [
        { at: 1, pattern: ['touch', 'smother', 'wings', 'gather'] },
        { at: 0.65, pattern: ['twinTouch', 'expose', 'collapse', 'shelter'] },
        { at: 0.3, pattern: ['talons', 'ending', 'lastFire', 'talons'] }
      ]
    }
  ]

  const EVENTS = [
    {
      id: 'shrine', name: '无名神龛', mark: '龛',
      text: '石龛里还有一撮温热的灰。它没有名字，却像在等你做出供奉。',
      options: [
        { label: '取暖', desc: '恢复 25 点生命。', effects: { heal: 25 } },
        { label: '添一把火', desc: '最大生命 +5，并恢复 5 点生命。', effects: { maxHp: 5, heal: 5 } },
        { label: '以血换物', desc: '失去 8 点生命，获得一件随机遗物。', effects: { damage: 8, relic: true } }
      ]
    },
    {
      id: 'gambler', name: '余烬赌徒', mark: '赌',
      text: '兜帽下的人把三枚棋子推到你面前。棋子都烧穿了底，没人知道哪一枚还算完整。',
      options: [
        { label: '押上 45 金币', desc: '支付 45 金币，获得一件随机遗物。', effects: { gold: -45, relic: true } },
        { label: '押上一段记忆', desc: '获得 60 金币与一张「迟疑」。', effects: { gold: 60, curse: true } },
        { label: '不赌', desc: '恢复 6 点生命后离开。', effects: { heal: 6 } }
      ]
    },
    {
      id: 'traveler', name: '失路旅人', mark: '旅',
      text: '旅人坐在路碑旁，包袱里只有几张尚未烧完的纸。他们愿意与你交换继续前行的方法。',
      options: [
        { label: '交换心得', desc: '获得一张随机非普通牌与 20 金币。', effects: { uncommonCard: true, gold: 20 } },
        { label: '共同研习', desc: '随机升级两张未升级的牌。', effects: { upgradeRandom: 2 } },
        { label: '分享干粮', desc: '恢复 15 点生命。', effects: { heal: 15 } }
      ]
    },
    {
      id: 'spring', name: '静水', mark: '泉',
      text: '火光到不了水底。水面平静得过分，却能洗去旅途留下的细小裂口。',
      options: [
        { label: '沉浸片刻', desc: '恢复最大生命的 35%。', effects: { healPct: 0.35 } },
        { label: '淬火', desc: '失去 5 点生命，最大生命 +5。', effects: { damage: 5, maxHp: 5 } },
        { label: '照见招式的瑕疵', desc: '随机升级一张牌。', effects: { upgradeRandom: 1 } }
      ]
    },
    {
      id: 'archive', name: '封存书页', mark: '书',
      text: '每一页都记着一种失败。你可以带走其中一页，但书也会记住你的迟疑。',
      options: [
        { label: '取走稀有书页', desc: '获得一张随机稀有牌与一张「迟疑」。', effects: { rareCard: true, curse: true } },
        { label: '卖掉抄本', desc: '获得 90 金币与一张「迟疑」。', effects: { gold: 90, curse: true } },
        { label: '只读不带', desc: '随机升级两张牌。', effects: { upgradeRandom: 2 } }
      ]
    },
    {
      id: 'fallenStar', name: '碎星', mark: '陨',
      text: '一块星骸横在路中央，内部仍有微光。取出它，就必须舍弃容纳它的那部分自己。',
      options: [
        { label: '剖出星核', desc: '最大生命 -5，获得一件随机遗物。', effects: { maxHp: -5, relic: true } },
        { label: '拆下碎片', desc: '失去 12 点生命，获得 100 金币。', effects: { damage: 12, gold: 100 } },
        { label: '借光休息', desc: '恢复 15 点生命。', effects: { heal: 15 } }
      ]
    },
    {
      id: 'legacy', name: '守夜人的遗产', mark: '遗',
      text: '旧守夜人留下三只箱子：一只装着盘缠，一只装着旧伤，还有一只装着没写完的招式。',
      options: [
        { label: '拿走盘缠', desc: '获得 50 金币。', effects: { gold: 50 } },
        { label: '背起旧伤', desc: '获得一件随机遗物与一张「迟疑」。', effects: { relic: true, curse: true } },
        { label: '读完手稿', desc: '获得一张随机稀有牌。', effects: { rareCard: true } }
      ]
    },
    {
      id: 'lastFire', name: '熄灭之火', mark: '烬',
      text: '火堆已经熄灭，余温只够做一件事。你把牌一张张放在灰上，等待某一张重新发亮。',
      options: [
        { label: '烧掉最旧的基础牌', desc: '移除一张随机「烬击」或「持火」，恢复 8 点生命。', effects: { removeBasic: true, heal: 8 } },
        { label: '把余温留在体内', desc: '最大生命 +6，并恢复 6 点生命。', effects: { maxHp: 6, heal: 6 } },
        { label: '收集灰烬卖掉', desc: '获得 40 金币。', effects: { gold: 40 } }
      ]
    }
  ]

  const NODE_TYPES = {
    battle: { name: '遭遇', mark: '战', desc: '普通战斗 · 金币与卡牌奖励' },
    elite: { name: '强敌', mark: '英', desc: '高风险精英 · 额外遗物奖励' },
    event: { name: '际遇', mark: '遇', desc: '未知事件 · 权衡代价与收获' },
    rest: { name: '休整', mark: '休', desc: '恢复生命、升级卡牌或增强生命' },
    shop: { name: '商店', mark: '商', desc: '购买卡牌与遗物，或移除卡牌' },
    treasure: { name: '遗藏', mark: '藏', desc: '金币与一件可选遗物' },
    boss: { name: '首领', mark: '王', desc: '幕底守关者 · 稀有奖励与永久成长' }
  }

  const ACTS = [
    { name: '第一幕 · 灰港', short: '灰港', subtitle: '在钟声里学会观察', normals: ['gnawer', 'moth', 'shell', 'bonePicker'], elite: 'bellGuard', boss: 'bellMaker' },
    { name: '第二幕 · 镜廊', short: '镜廊', subtitle: '每一次迟疑都被映出', normals: ['dancer', 'binder', 'priest', 'devourer'], elite: 'mirrorWarden', boss: 'mirror' },
    { name: '第三幕 · 长夜', short: '长夜', subtitle: '带着仍然燃烧的东西', normals: ['hound', 'pyre', 'giant', 'eater'], elite: 'judge', boss: 'night' }
  ]

  const DIFFICULTIES = [
    { name: '旅路', desc: '标准数值，适合初次游玩', hpScale: 1, damageBonus: 0 },
    { name: '深烬 I', desc: '敌人生命 +10%，攻击伤害 +1', hpScale: 1.1, damageBonus: 1 },
    { name: '深烬 II', desc: '敌人生命 +20%，攻击伤害 +1', hpScale: 1.2, damageBonus: 1 },
    { name: '深烬 III', desc: '敌人生命 +30%，攻击伤害 +2', hpScale: 1.3, damageBonus: 2 }
  ]

  const DATA = { SAVE_KEY, META_KEY, KITS, CARDS, RELICS, ENEMIES, EVENTS, NODE_TYPES, ACTS, DIFFICULTIES }
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA
  root.EmberData = DATA
})(typeof window !== 'undefined' ? window : globalThis)
