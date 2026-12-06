/* 音游抽卡 · 数据
   卡面信息（曲名 / 曲师 / 收录）按各音游 wiki 与官方资料整理，作为同人收藏游戏使用。
   稀有度按曲目在音游圈的地位划分，与谱面难度无关。 */
;(function (root) {
  'use strict'

  const rarities = [
    { id: 'N', name: '普通', color: '#7f8797' },
    { id: 'R', name: '精良', color: '#4c8dff' },
    { id: 'SR', name: '稀有', color: '#a06cff' },
    { id: 'SSR', name: '史诗', color: '#f0a13c' },
    { id: 'UR', name: '传说', color: '#ff5c8a' }
  ]

  const cards = [
    // ── UR 传说 ──────────────────────────────────────────────
    { id: 'grievous-lady', name: 'Grievous Lady', artist: 'Team Grimoire vs Laur', rarity: 'UR', games: ['Arcaea', 'maimai', 'CHUNITHM', '音击', 'Groove Coaster', 'Cytus II'], tags: ['boss', '联动'], note: 'Arcaea 第一首隐藏魔王曲，很多人心里的难度代名词。' },
    { id: 'fracture-ray', name: 'Fracture Ray', artist: 'Sakuzyo', rarity: 'UR', games: ['Arcaea', 'Tone Sphere', 'CHUNITHM', 'Cytus II'], tags: ['boss', 'artcore', '联动'], note: '削除为 Arcaea 写的隐藏魔王曲，碎拍堆满全曲。' },
    { id: 'tempestissimo', name: 'Tempestissimo', artist: 't+pazolite', rarity: 'UR', games: ['Arcaea'], tags: ['boss', '高速'], note: 't+pazolite 的高速曲，3.0 主线终盘的招牌。' },
    { id: 'testify', name: 'Testify', artist: 'void (Mournfinale) feat. 星熊南巫', rarity: 'UR', games: ['Arcaea'], tags: ['boss', 'artcore'], note: 'Arcaea 剧情收束时的最终曲，void 的作品。' },
    { id: 'aegleseeker', name: 'Aegleseeker', artist: 'Silentroom vs Frums', rarity: 'UR', games: ['Arcaea'], tags: ['artcore'], note: 'Silentroom 与 Frums 的合作曲，谱面同样不好惹。' },
    { id: 'arcana-eden', name: 'Arcana Eden', artist: 'Team Grimoire vs Sakuzyo vs Laur', rarity: 'UR', games: ['Arcaea'], tags: ['boss', 'artcore'], note: 'Team Grimoire、Sakuzyo、Laur 三人合作的终盘曲。' },
    { id: 'rrharil', name: "Rrhar'il", artist: 'Team Grimoire', rarity: 'UR', games: ['Phigros', 'Lanota', 'Rotaeno', 'KALPA'], tags: ['boss', '联动'], note: 'Phigros 时钟连结章的魔王曲，AT 谱面定数 17。' },
    { id: 'spasmodic', name: 'Spasmodic', artist: '姜米條☆颶風~♪元力上人♪', rarity: 'UR', games: ['Phigros'], tags: ['boss', '中国曲师'], note: '姜米條的 Phigros 名曲，中国曲师最有辨识度的一首。' },

    // ── SSR 史诗 ─────────────────────────────────────────────
    { id: 'axium-crisis', name: 'Axium Crisis', artist: 'ak+q', rarity: 'SSR', games: ['Arcaea', 'CHUNITHM', 'Cytus II'], tags: ['boss', '联动'], note: '对立线的关键曲目，异象解禁的开端之一。' },
    { id: 'sheriruth', name: 'Sheriruth', artist: 'Team Grimoire', rarity: 'SSR', games: ['Arcaea'], tags: ['boss'], note: 'Team Grimoire 的早期高难曲，谱面压力很大。' },
    { id: 'cyaegha', name: 'Cyaegha', artist: 'USAO', rarity: 'SSR', games: ['Arcaea'], tags: ['boss'], note: 'USAO 的硬派电子，Build 段落很出名。' },
    { id: 'dantalion', name: 'Dantalion', artist: 'Team Grimoire', rarity: 'SSR', games: ['Arcaea'], tags: ['boss'], note: 'Team Grimoire 的暗黑系曲目，魔王味很足。' },
    { id: 'ringed-genesis', name: 'Ringed Genesis', artist: 'Edelritter', rarity: 'SSR', games: ['Arcaea'], tags: ['boss'], note: 'Edelritter 的曲目，长条与碎拍都不少。' },
    { id: 'world-vanquisher', name: 'World Vanquisher', artist: 'void (Mournfinale)', rarity: 'SSR', games: ['Arcaea'], tags: [], note: 'void 的作品，节奏变化很多。' },
    { id: 'lamia', name: 'LAMIA', artist: 'BlackY', rarity: 'SSR', games: ['Arcaea'], tags: [], note: 'BlackY 的电子曲，旋律抓耳。' },
    { id: 'pentiment', name: 'Pentiment', artist: 'Nothing But Requiem with Museo', rarity: 'SSR', games: ['Arcaea'], tags: ['boss'], note: 'Nothing But Requiem 与 Museo 的合作曲。' },
    { id: 'halcyon', name: 'Halcyon', artist: 'xi', rarity: 'SSR', games: ['Arcaea'], tags: ['旋律'], note: 'xi 的经典曲目，旋律线很长。' },
    { id: 'pragmatism', name: 'PRAGMATISM', artist: 'Laur', rarity: 'SSR', games: ['Arcaea'], tags: [], note: 'Laur 的代表作之一，节奏密度很高。' },
    { id: 'distorted-fate', name: 'Distorted Fate', artist: 'Sakuzyo', rarity: 'SSR', games: ['Phigros'], tags: ['boss'], note: 'Sakuzyo 写给 Phigros 的高难曲。' },
    { id: 'igallta', name: 'Igallta', artist: 'Se-U-Ra', rarity: 'SSR', games: ['Phigros'], tags: ['boss'], note: 'Se-U-Ra 的 Phigros 魔王曲，谱面层级很出名。' },
    { id: 'qzkago-requiem', name: 'QZKago Requiem', artist: 't+pazolite', rarity: 'SSR', games: ['Phigros', 'maimai'], tags: ['boss', '联动'], note: 't+pazolite 的 maimai 名曲，Phigros 联动收录。' },
    { id: 'destruction-321', name: 'DESTRUCTION 3,2,1', artist: 'Normal1zer vs. Broken Nerdz', rarity: 'SSR', games: ['Phigros'], tags: ['高速'], note: 'Normal1zer 与 Broken Nerdz 的高速曲。' },
    { id: 'guru', name: '尊師 ～The Guru～', artist: 'rider', rarity: 'SSR', games: ['Phigros'], tags: ['boss', '和风'], note: 'rider 的和风曲，Phigros 里人气很高。' },
    { id: 'mopemope', name: 'もぺもぺ', artist: 'LeaF', rarity: 'SSR', games: ['Phigros'], tags: ['高速', 'vocaloid'], note: 'LeaF 的高 BPM 曲，Phigros 的名场面之一。' },

    // ── SR 稀有 ─────────────────────────────────────────────
    { id: 'arcahv', name: 'Arcahv', artist: 'Feryquitous', rarity: 'SR', games: ['Arcaea'], tags: ['artcore'], note: 'Feryquitous 的 Artcore，钢琴与碎拍。' },
    { id: 'einherjar-joker', name: 'Einherjar Joker', artist: 'DJ Genki vs Gram', rarity: 'SR', games: ['Arcaea'], tags: [], note: 'DJ Genki 与 Gram 的合作曲。' },
    { id: 'ignotus', name: 'Ignotus', artist: 'ak+q', rarity: 'SR', games: ['Arcaea'], tags: [], note: 'ak+q 的早期曲目，旋律清爽。' },
    { id: 'essence-of-twilight', name: 'Essence of Twilight', artist: 'ak+q', rarity: 'SR', games: ['Arcaea'], tags: ['旋律'], note: 'ak+q 的作品，氛围感很强。' },
    { id: 'nhelv', name: 'Nhelv', artist: 'Silentroom', rarity: 'SR', games: ['Arcaea'], tags: ['artcore'], note: 'Silentroom 的曲目，节奏切分复杂。' },
    { id: 'felis', name: 'Felis', artist: 'M2U', rarity: 'SR', games: ['Arcaea'], tags: ['旋律'], note: 'M2U 的旋律曲，听感轻快。' },
    { id: 'lost-civilization', name: 'Lost Civilization', artist: 'Laur vs CK', rarity: 'SR', games: ['Arcaea'], tags: [], note: 'Laur 与 CK 的合作曲。' },
    { id: 'blrink', name: 'BLRINK', artist: 'Sta', rarity: 'SR', games: ['Arcaea'], tags: [], note: 'Sta 的曲目，节奏轻快。' },
    { id: 'singularity', name: 'Singularity', artist: 'ETIA.', rarity: 'SR', games: ['Arcaea'], tags: [], note: 'ETIA. 的电子曲，旋律和鼓点都很满。' },
    { id: 'antagonism', name: 'Antagonism', artist: 'Yooh vs. siromaru', rarity: 'SR', games: ['Arcaea'], tags: ['高速'], note: 'Yooh 与 siromaru 的合作曲，高速。' },
    { id: 'malicious-mischance', name: 'Malicious Mischance', artist: 's-don', rarity: 'SR', games: ['Arcaea'], tags: [], note: 's-don 的曲目，段落变化很多。' },
    { id: 'modelista', name: 'Modelista', artist: 'HiTECH NINJA', rarity: 'SR', games: ['Arcaea'], tags: [], note: 'HiTECH NINJA 的曲目，BPM 很高。' },
    { id: 'ether-strike', name: 'Ether Strike', artist: 'Akira Complex', rarity: 'SR', games: ['Arcaea'], tags: ['artcore'], note: 'Akira Complex 的角色曲之一，Artcore 味浓。' },
    { id: '1f1e33', name: '#1f1e33', artist: 'かめりあ', rarity: 'SR', games: ['Arcaea'], tags: ['高速'], note: 'かめりあ 的高速曲，名字来自颜色代码。' },
    { id: 'lament-rain', name: 'Lament Rain', artist: 'Ashrount vs. 打打だいず', rarity: 'SR', games: ['Arcaea'], tags: ['中国曲师'], note: 'Ashrount 与打打だいず的合作曲。' },
    { id: 'clock-paradox', name: 'Clock Paradox', artist: 'WyvernP', rarity: 'SR', games: ['Phigros'], tags: [], note: 'WyvernP 的曲目，Phigros 早期名曲。' },
    { id: 'another-me', name: 'Another Me', artist: 'D_AAN', rarity: 'SR', games: ['Phigros'], tags: [], note: 'D_AAN 的作品，旋律性强。' },
    { id: 'break-over', name: 'Break Over', artist: 'K-forest', rarity: 'SR', games: ['Phigros'], tags: [], note: 'K-forest 的曲目。' },
    { id: 'wavetapper', name: 'Wavetapper', artist: 'Frums', rarity: 'SR', games: ['Phigros'], tags: ['artcore'], note: 'Frums 的怪拍曲，节奏几乎不讲道理。' },
    { id: 'shadow-ark-six', name: '望影の方舟Six', artist: 'Se-U-Ra', rarity: 'SR', games: ['Phigros'], tags: ['和风'], note: 'Se-U-Ra 的和风曲，长条与连打都有。' },
    { id: 'goodtek', name: 'GOODTEK', artist: 'EBIMAYO', rarity: 'SR', games: ['Phigros'], tags: [], note: 'EBIMAYO 的经典曲目，GOOD 系列的开端。' },
    { id: 'goodworld', name: 'GOODWORLD', artist: 'EBIMAYO', rarity: 'SR', games: ['Phigros'], tags: [], note: 'EBIMAYO 的 GOOD 系列续作。' },
    { id: 'exoplanetary-mirage', name: 'Exoplanetary Mirage', artist: 'Camellia', rarity: 'SR', games: ['Phigros'], tags: ['高速'], note: 'Camellia 的曲目，高速。' },
    { id: 'erabye-connection', name: '+ERABY+E CONNEC+10N', artist: 'かめりあ', rarity: 'SR', games: ['Phigros'], tags: ['高速'], note: 'かめりあ 的曲目，节奏极密。' },
    { id: 'hydra', name: 'Hydra', artist: 'James Landino X Akira Complex', rarity: 'SR', games: ['Phigros'], tags: [], note: 'James Landino 与 Akira Complex 的合作曲。' },
    { id: 'oshama-scramble', name: 'Oshama Scramble!', artist: 't+pazolite', rarity: 'SR', games: ['maimai'], tags: ['高速'], note: 't+pazolite 的 maimai 名曲，高速连打。' },
    { id: 'nine-point-eight', name: 'Nine Point Eight', artist: 'Mili', rarity: 'SR', games: ['Deemo'], tags: ['钢琴', '旋律'], note: 'Mili 的 Deemo 名曲，钢琴与故事感。' },

    // ── R 精良 ──────────────────────────────────────────────
    { id: 'scarlet-cage', name: 'Scarlet Cage', artist: 'Daisuke Kurosawa', rarity: 'R', games: ['Arcaea'], tags: [], note: 'Daisuke Kurosawa 的曲目，旋律直接。' },
    { id: 'far-away-light', name: 'Far Away Light', artist: 'technoplanet feat. はるの&黒沢ダイスケ', rarity: 'R', games: ['Arcaea'], tags: [], note: 'technoplanet 的人声曲。' },
    { id: 'auxesia', name: 'Auxesia', artist: 'ginkiha', rarity: 'R', games: ['Arcaea'], tags: [], note: 'ginkiha 的曲目，听感舒展。' },
    { id: 'corruption', name: 'Corruption', artist: '3R2', rarity: 'R', games: ['Arcaea'], tags: [], note: '3R2 的电子曲。' },
    { id: 'glow', name: 'Glow', artist: 'SPACELECTRO', rarity: 'R', games: ['Arcaea'], tags: [], note: 'SPACELECTRO 的曲目。' },
    { id: 'mazy-metroplex', name: 'Mazy Metroplex', artist: 'aran', rarity: 'R', games: ['Arcaea'], tags: [], note: 'aran 的曲目，节奏跳跃。' },
    { id: 'vexaria', name: 'Vexaria', artist: 'ak+q', rarity: 'R', games: ['Arcaea'], tags: [], note: 'ak+q 的早期曲目。' },
    { id: 'babaroque', name: 'Babaroque', artist: 'cYsmix', rarity: 'R', games: ['Arcaea'], tags: [], note: 'cYsmix 的曲目，旋律明快。' },
    { id: 'sulfur', name: 'Sulfur', artist: 'ぺのれり', rarity: 'R', games: ['Arcaea'], tags: [], note: 'ぺのれり 的曲目。' },
    { id: 'syro', name: 'Syro', artist: 'Mitomoro', rarity: 'R', games: ['Arcaea'], tags: [], note: 'Mitomoro 的曲目。' },
    { id: 'be-there', name: 'Be There', artist: 'PSYQUI', rarity: 'R', games: ['Arcaea'], tags: [], note: 'PSYQUI 的曲目，律动轻快。' },
    { id: 'dreadnought', name: 'Dreadnought', artist: 'Mastermind (xi + nora2r)', rarity: 'R', games: ['Arcaea'], tags: [], note: 'xi 与 nora2r 的合作曲。' },
    { id: 'trap-crow', name: 'Trap Crow', artist: 'Puru', rarity: 'R', games: ['Arcaea'], tags: [], note: 'Puru 的曲目。' },
    { id: 'alterale', name: 'AlterAle', artist: 'Arik Kau Delay (アラ&かゆき&でり)', rarity: 'R', games: ['Arcaea'], tags: [], note: '三人合作的曲目。' },
    { id: 'glory-road', name: 'GLORY：ROAD', artist: 'uma vs. モリモリあつし', rarity: 'R', games: ['Arcaea'], tags: [], note: 'uma 与 モリモリあつし 的合作曲。' },
    { id: 'antithese', name: 'Antithese', artist: 'Blacklolita', rarity: 'R', games: ['Arcaea'], tags: [], note: 'Blacklolita 的电子曲。' },
    { id: 'chronostasis', name: 'Chronostasis', artist: '黒皇帝', rarity: 'R', games: ['Arcaea'], tags: [], note: '黒皇帝 的曲目。' },
    { id: 'stasis', name: 'Stasis', artist: 'Maozon', rarity: 'R', games: ['Phigros'], tags: [], note: 'Maozon 的曲目。' },
    { id: 'final-step', name: 'Final Step!', artist: 'Lime', rarity: 'R', games: ['Phigros'], tags: [], note: 'Lime 的曲目，轻快。' },
    { id: 'absolute-disorder', name: 'AbsoluTe disoRdeR', artist: 'Acute Disarray', rarity: 'R', games: ['Phigros'], tags: [], note: 'Acute Disarray 的曲目。' },
    { id: 'cthugha', name: 'Cthugha', artist: 'USAO', rarity: 'R', games: ['Phigros'], tags: [], note: 'USAO 的曲目，低音很重。' },
    { id: 'qingqiu', name: '青丘', artist: 'BLACK 0', rarity: 'R', games: ['Phigros'], tags: ['和风'], note: 'BLACK 0 的曲目，东方味很浓。' },
    { id: 'winter-cube', name: 'Winter ↑cube↓', artist: 'Ctymax feat. NceS', rarity: 'R', games: ['Phigros'], tags: [], note: 'Ctymax 的人声曲。' },
    { id: 'mobilys', name: 'MOBILYS', artist: 'Dachs', rarity: 'R', games: ['Phigros'], tags: [], note: 'Dachs 的曲目。' },
    { id: 'hate', name: 'ハテ', artist: 'rN || Frums', rarity: 'R', games: ['Phigros'], tags: [], note: 'rN 与 Frums 的合作曲。' },
    { id: 'petrichor', name: 'Petrichor', artist: 'void (Mournfinale)', rarity: 'R', games: ['Phigros'], tags: [], note: 'void 的曲目，氛围安静。' },
    { id: 'brain-power', name: 'Brain Power', artist: 'NOMA', rarity: 'R', games: ['Muse Dash'], tags: [], note: 'NOMA 的曲目，Muse Dash 里很常见。' },

    // ── N 普通 ──────────────────────────────────────────────
    { id: 'oblivia', name: 'Oblivia', artist: 'Saiph', rarity: 'N', games: ['Arcaea'], tags: [], note: 'Saiph 的曲目，旋律轻。' },
    { id: 'galaxy-friends', name: 'Galaxy Friends', artist: 'Kobaryo', rarity: 'N', games: ['Arcaea'], tags: [], note: 'Kobaryo 的曲目，节奏跳跃。' },
    { id: 'sakura-fubuki', name: 'Sakura Fubuki', artist: 'Street', rarity: 'N', games: ['Arcaea'], tags: ['和风'], note: 'Street 的曲目，和风旋律。' },
    { id: 'revixy', name: 'ReviXy', artist: 'ikaruga_nex', rarity: 'N', games: ['Arcaea'], tags: [], note: 'ikaruga_nex 的曲目。' },
    { id: 'vindication', name: 'Vindication', artist: 'Laur', rarity: 'N', games: ['Arcaea'], tags: [], note: 'Laur 的早期曲目。' },
    { id: '996', name: '996', artist: '李化禹', rarity: 'N', games: ['Phigros'], tags: ['中国曲师'], note: '李化禹的曲目，名字就是主题。' },
    { id: 'cryout', name: 'cryout', artist: 'Ju_E', rarity: 'N', games: ['Phigros'], tags: [], note: 'Ju_E 的曲目。' },
    { id: 'water', name: 'WATER', artist: 'A-39/沙包P', rarity: 'N', games: ['Phigros'], tags: ['中国曲师'], note: '沙包P 的曲目。' },
    { id: 'fuli-auto-buster', name: 'FULi AUTO BUSTER', artist: 'MYUKKE.', rarity: 'N', games: ['Phigros'], tags: [], note: 'MYUKKE. 的曲目，节奏碎。' },
    { id: 'magenta-potion', name: 'Magenta Potion', artist: 'EmoCo.', rarity: 'N', games: ['Phigros'], tags: [], note: 'EmoCo. 的曲目。' },
    { id: 'volcanic', name: 'volcanic', artist: 'DETRO a.k.a. ルゼ', rarity: 'N', games: ['Phigros'], tags: [], note: 'DETRO 的曲目，鼓点很密。' }
  ]

  /* 卡包
     price         星屑价格，daily 包为 0
     count         一包几张
     pool          池子：all / 按 tag / 按 game / 按稀有度集合
     minRarity     包内最后一张至少这个稀有度
     boost         稀有度权重加成
     unlockLevel   解锁等级 */
  const packs = [
    { id: 'daily', name: '每日签到包', group: '每日', desc: '每天免费开一次，3 张', count: 3, price: 0, daily: true, pool: { kind: 'all' }, unlockLevel: 1 },
    { id: 'normal', name: '常驻卡包', group: '常驻', desc: '5 张随机曲目卡', count: 5, price: 120, pool: { kind: 'all' }, unlockLevel: 1 },
    { id: 'ten', name: '十连卡包', group: '常驻', desc: '10 张，最后一张至少 SR', count: 10, price: 1000, minRarity: 'SR', pool: { kind: 'all' }, unlockLevel: 5 },

    { id: 'artcore', name: 'Artcore 精选', group: '主题', desc: '4 张 Artcore 曲目', count: 4, price: 240, pool: { kind: 'tag', tag: 'artcore' }, boost: { SR: 1.2, SSR: 1.4, UR: 1.5 }, unlockLevel: 2 },
    { id: 'cn', name: '中国曲师包', group: '主题', desc: '3 张中国曲师作品', count: 3, price: 160, pool: { kind: 'tag', tag: '中国曲师' }, unlockLevel: 2 },
    { id: 'wafu', name: '和风曲包', group: '主题', desc: '3 张和风曲目', count: 3, price: 160, pool: { kind: 'tag', tag: '和风' }, unlockLevel: 3 },
    { id: 'boss', name: '魔王曲包', group: '主题', desc: '3 张魔王曲，最后一张至少 SR', count: 3, price: 600, minRarity: 'SR', pool: { kind: 'tag', tag: 'boss' }, unlockLevel: 4 },
    { id: 'low', name: '拾遗卡包', group: '主题', desc: '4 张，只出普通与精良', count: 4, price: 140, pool: { kind: 'rarities', rarities: ['N', 'R'] }, unlockLevel: 1 },

    { id: 'sr', name: 'SR 保底包', group: '稀有度', desc: '3 张，最后一张至少 SR', count: 3, price: 320, minRarity: 'SR', pool: { kind: 'all' }, unlockLevel: 3 },
    { id: 'legend', name: '传说祈愿', group: '稀有度', desc: '1 张，至少 SSR，UR 概率大幅提升', count: 1, price: 1000, minRarity: 'SSR', boost: { UR: 5 }, pool: { kind: 'all' }, unlockLevel: 10 },

    { id: 'arcaea', name: 'Arcaea 精选', group: '音游', desc: '5 张 Arcaea 收录曲', count: 5, price: 180, pool: { kind: 'game', game: 'Arcaea' }, unlockLevel: 1 },
    { id: 'phigros', name: 'Phigros 精选', group: '音游', desc: '5 张 Phigros 收录曲', count: 5, price: 180, pool: { kind: 'game', game: 'Phigros' }, unlockLevel: 1 },
    { id: 'maimai', name: 'maimai 精选', group: '音游', desc: '3 张 maimai 收录曲', count: 3, price: 240, pool: { kind: 'game', game: 'maimai' }, unlockLevel: 2 }
  ]

  /* 成就：check(s) 收到统计对象，prog(s) 返回 [当前, 目标] */
  const achievements = [
    { id: 'first-pull', name: '第一次开包', desc: '开一次任意卡包', cat: '抽卡', reward: { dust: 80 }, prog: (s) => [s.pulls.total, 1], check: (s) => s.pulls.total >= 1 },
    { id: 'ten-pull', name: '十连手气', desc: '开一次十连卡包', cat: '抽卡', reward: { dust: 200, packs: [['normal', 1]] }, prog: (s) => [s.pulls.ten, 1], check: (s) => s.pulls.ten >= 1 },
    { id: 'pull-50', name: '手热了', desc: '累计抽卡 50 张', cat: '抽卡', reward: { dust: 300 }, prog: (s) => [s.pulls.total, 50], check: (s) => s.pulls.total >= 50 },
    { id: 'pull-200', name: '常驻居民', desc: '累计抽卡 200 张', cat: '抽卡', reward: { dust: 800, packs: [['sr', 1]] }, prog: (s) => [s.pulls.total, 200], check: (s) => s.pulls.total >= 200 },
    { id: 'pull-500', name: '卡包黑洞', desc: '累计抽卡 500 张', cat: '抽卡', reward: { dust: 1500, packs: [['legend', 1]] }, prog: (s) => [s.pulls.total, 500], check: (s) => s.pulls.total >= 500 },

    { id: 'unique-10', name: '收藏起步', desc: '收集 10 张不同曲目', cat: '收集', reward: { dust: 150 }, prog: (s) => [s.uniq, 10], check: (s) => s.uniq >= 10 },
    { id: 'unique-30', name: '曲库成型', desc: '收集 30 张不同曲目', cat: '收集', reward: { dust: 400, packs: [['normal', 1]] }, prog: (s) => [s.uniq, 30], check: (s) => s.uniq >= 30 },
    { id: 'unique-60', name: '半个音游库', desc: '收集 60 张不同曲目', cat: '收集', reward: { dust: 900, packs: [['sr', 1]] }, prog: (s) => [s.uniq, 60], check: (s) => s.uniq >= 60 },
    { id: 'unique-all', name: '全曲集齐', desc: '收集全部曲目卡', cat: '收集', reward: { dust: 2000, packs: [['legend', 1]] }, prog: (s) => [s.uniq, s.totalCards], check: (s) => s.uniq >= s.totalCards },
    { id: 'all-rarity', name: '全谱面', desc: '五种稀有度各收集一张', cat: '收集', reward: { dust: 400, packs: [['normal', 1]] }, prog: (s) => [s.raritiesOwned, 5], check: (s) => s.raritiesOwned >= 5 },
    { id: 'games-5', name: '跨游旅行者', desc: '收集到 5 个不同音游的曲目', cat: '收集', reward: { dust: 500, packs: [['normal', 1]] }, prog: (s) => [s.gamesOwned, 5], check: (s) => s.gamesOwned >= 5 },

    { id: 'first-sr', name: '见紫', desc: '抽到第一张 SR', cat: '稀有度', reward: { dust: 100 }, prog: (s) => [s.pulls.byRarity.SR, 1], check: (s) => s.pulls.byRarity.SR >= 1 },
    { id: 'first-ssr', name: '见金', desc: '抽到第一张 SSR', cat: '稀有度', reward: { dust: 250 }, prog: (s) => [s.pulls.byRarity.SSR, 1], check: (s) => s.pulls.byRarity.SSR >= 1 },
    { id: 'first-ur', name: '见虹', desc: '抽到第一张 UR', cat: '稀有度', reward: { dust: 600, packs: [['normal', 1]] }, prog: (s) => [s.pulls.byRarity.UR, 1], check: (s) => s.pulls.byRarity.UR >= 1 },
    { id: 'ur-5', name: '虹光满手', desc: '累计抽到 5 张 UR', cat: '稀有度', reward: { dust: 1200, packs: [['legend', 1]] }, prog: (s) => [s.pulls.byRarity.UR, 5], check: (s) => s.pulls.byRarity.UR >= 5 },
    { id: 'ssr-10', name: '金光十次', desc: '累计抽到 10 张 SSR', cat: '稀有度', reward: { dust: 600 }, prog: (s) => [s.pulls.byRarity.SSR, 10], check: (s) => s.pulls.byRarity.SSR >= 10 },
    { id: 'double-ssr', name: '双黄', desc: '同一包里出两张 SSR 以上', cat: '稀有度', reward: { dust: 500, packs: [['sr', 1]] }, prog: (s) => [s.pulls.maxSSR, 2], check: (s) => s.pulls.maxSSR >= 2 },

    { id: 'arcaea-all', name: 'Arcaea 全收录', desc: '集齐卡池里所有 Arcaea 卡', cat: '游戏', reward: { dust: 700, packs: [['legend', 1]] }, prog: (s) => [s.games.Arcaea.own, s.games.Arcaea.total], check: (s) => s.games.Arcaea.own >= s.games.Arcaea.total },
    { id: 'phigros-all', name: 'Phigros 全收录', desc: '集齐卡池里所有 Phigros 卡', cat: '游戏', reward: { dust: 700, packs: [['legend', 1]] }, prog: (s) => [s.games.Phigros.own, s.games.Phigros.total], check: (s) => s.games.Phigros.own >= s.games.Phigros.total },
    { id: 'boss-all', name: '魔王全收', desc: '集齐所有魔王曲', cat: '游戏', reward: { dust: 800, packs: [['sr', 1]] }, prog: (s) => [s.tags.boss.own, s.tags.boss.total], check: (s) => s.tags.boss.own >= s.tags.boss.total },
    { id: 'cn-all', name: '中国曲师全收', desc: '集齐所有中国曲师作品', cat: '游戏', reward: { dust: 500, packs: [['cn', 1]] }, prog: (s) => [s.tags['中国曲师'].own, s.tags['中国曲师'].total], check: (s) => s.tags['中国曲师'].own >= s.tags['中国曲师'].total },
    { id: 'artcore-all', name: 'Artcore 全收', desc: '集齐所有 Artcore 曲目', cat: '游戏', reward: { dust: 500, packs: [['artcore', 1]] }, prog: (s) => [s.tags.artcore.own, s.tags.artcore.total], check: (s) => s.tags.artcore.own >= s.tags.artcore.total },

    { id: 'level-5', name: 'Lv.5', desc: '收藏等级到达 5', cat: '里程碑', reward: { dust: 150, packs: [['normal', 1]] }, prog: (s) => [s.level, 5], check: (s) => s.level >= 5 },
    { id: 'level-10', name: 'Lv.10', desc: '收藏等级到达 10', cat: '里程碑', reward: { dust: 300, packs: [['sr', 1]] }, prog: (s) => [s.level, 10], check: (s) => s.level >= 10 },
    { id: 'level-20', name: 'Lv.20', desc: '收藏等级到达 20', cat: '里程碑', reward: { dust: 500, packs: [['arcaea', 1]] }, prog: (s) => [s.level, 20], check: (s) => s.level >= 20 },
    { id: 'level-30', name: 'Lv.30', desc: '收藏等级到达 30', cat: '里程碑', reward: { dust: 1000, packs: [['legend', 1]] }, prog: (s) => [s.level, 30], check: (s) => s.level >= 30 },
    { id: 'streak-3', name: '连续三天', desc: '连续签到 3 天', cat: '里程碑', reward: { dust: 200 }, prog: (s) => [s.streak, 3], check: (s) => s.streak >= 3 },
    { id: 'streak-7', name: '一周全勤', desc: '连续签到 7 天', cat: '里程碑', reward: { dust: 400, packs: [['sr', 1]] }, prog: (s) => [s.streak, 7], check: (s) => s.streak >= 7 },
    { id: 'spend-2000', name: '一掷千金', desc: '累计花掉 2000 星屑', cat: '里程碑', reward: { dust: 300 }, prog: (s) => [s.dustSpent, 2000], check: (s) => s.dustSpent >= 2000 },
    { id: 'grieved', name: '直面魔王', desc: '抽到 Grievous Lady', cat: '里程碑', reward: { dust: 300 }, prog: (s) => [s.owned['grievous-lady'] ? 1 : 0, 1], check: (s) => !!s.owned['grievous-lady'] },
    { id: 'testify', name: '见证终章', desc: '抽到 Testify', cat: '里程碑', reward: { dust: 300 }, prog: (s) => [s.owned['testify'] ? 1 : 0, 1], check: (s) => !!s.owned['testify'] }
  ]

  root.GachaData = { rarities, cards, packs, achievements }
})(typeof window !== 'undefined' ? window : globalThis)
