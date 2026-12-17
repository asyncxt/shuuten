// 云海邮差 · 纯规则引擎，游戏、关卡工具、提示共用同一套航行规则。
"use strict";
const Wind = (() => {
  const dirs = "URDL", arrows = "^>v<", step = [-8, 1, 8, -1];
  const STAMP = 16, KEY = 32, TIDE = 64;
  function read(raw) {
    const cells = raw.replace(/\s/g, "");
    const start = cells.indexOf("S"), end = cells.indexOf("E");
    const items = new Uint16Array(64);
    let letters = 0, ice = 0;
    for (let p = 0; p < 64; p++) {
      const c = cells[p];
      if (c === "m") items[p] = 1 << letters++;
      if (c === "i") items[p] = 128 << ice++;
      if (c === "*") items[p] = STAMP;
    }
    let normal = (1 << letters) - 1;
    let blue = cells.indexOf("b");
    if (blue >= 0) items[blue] = 1 << letters++;
    const all = (1 << letters) - 1;
    return {cells, items, start, end, all, normal, letters, tide: cells.includes("t") || cells.includes("u"),
      warp: cells.indexOf("o") + cells.lastIndexOf("o")};
  }
  function blocked(c, item, bits) {
    return c === "#" || (c === "g" && !(bits & KEY)) ||
      (c === "t" && !(bits & TIDE)) || (c === "u" && !!(bits & TIDE)) || (c === "i" && !!(item & bits));
  }
  // 低六位是位置，余下位保存信件、邮票和机关。每个停靠点都是唯一的搜索状态。
  const arrived = (b, s) => (s & 63) === b.end && ((s >> 6) & b.all) === b.all;
  function fly(b, state, d, path) {
    let p = state & 63, bits = state >> 6, moved = false;
    const {cells, items} = b;
    for (let n = 0; n < 96; n++) {
      const q = p + step[d], c = cells[q], item = items[q];
      if (q < 0 || q >= 64 || ((d & 1) && (q >> 3) !== (p >> 3)) || blocked(c, item, bits)) break;
      p = q;
      moved = true;
      if (c !== "b" || (bits & b.normal) === b.normal) bits |= item;
      if (c === "k") bits ^= KEY;
      if (path) path.push({p, bits, d});
      if (c === "a" || (p === b.end && (bits & b.all) === b.all)) break;
      if (c === "o") {
        p = b.warp - p;
        if (path) path.push({p, bits, d, jump: true});
      }
      const turn = arrows.indexOf(c);
      if (turn >= 0) d = turn;
      if (n === 95) return -1; // 循环风路不允许起飞
    }
    if (!moved) return -1;
    if (b.tide) bits ^= TIDE;
    const next = p | (bits << 6);
    return state === next ? -1 : next;
  }
  function replay(b, route) {
    const history = [b.start];
    let state = b.start;
    for (const key of route) {
      const d = dirs.indexOf(key);
      if (d < 0 || arrived(b, state)) throw Error("航迹不合法");
      state = fly(b, state, d);
      if (state < 0) throw Error("航迹与地图不符");
      history.push(state);
    }
    return history;
  }
  function solve(b, start = b.start, stamp = true) {
    const queue = [start], prev = new Map([[start, -1]]);
    for (let head = 0; head < queue.length; head++) {
      const s = queue[head];
      if (arrived(b, s)) {
        if (stamp && !((s >> 6) & STAMP)) continue;
        let answer = "", x = s;
        while (x !== start) {
          const link = prev.get(x);
          answer = dirs[link & 3] + answer;
          x = link >> 2;
        }
        return answer;
      }
      for (let i = 0; i < 4; i++) {
        const next = fly(b, s, i);
        if (next < 0 || prev.has(next)) continue;
        prev.set(next, (s << 2) | i);
        queue.push(next);
      }
    }
    return null;
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  // 每章的机关有自己的组合顺序。额外航线也先验算再交给玩家。
  const features = [
    ["","","","","","","","","","","",""],
    ["ff","ff","fff","fff","ffff","ff","fff","ffff","ffff","ffff","fffff","fffff"],
    ["aa","aaa","aaa","aaaa","aaf","aaaff","aaaf","aaaff","aaaaff","aafff","aaafff","aaaffff"],
    ["oo","oo","oo","ooa","oof","ooaa","ooff","ooaff","ooaaf","oofff","ooaaff","ooaaaff"],
    ["kgg","kgg","kkgg","kkgg","kggf","kkgga","kggoo","kkggff","kkggaa","kkggoof","kkggooa","kkgggooff"],
    ["ii","iii","iii","iia","iiff","iioo","iiiaa","iikgg","iiioof","iiikkaagg","iiiaffoo","iiikggfoo"],
    ["ttuu","ttuu","tttuu","ttuu","ttuuaa","ttuuff","ttuuoo","ttuuii","ttuukgg","ttuuaff","ttuuiioo","ttuukkggf"],
    ["b","bff","baa","boo","bkgg","biii","bttuu","booffa","bkkggii","bttuukgg","bttuuiioo","bttuukggifoo"]
  ];
  function generate(seed, zone, stage, budget = 40, target = 12) {
    const rnd = random(seed);
    let best = null, high = -Infinity;
    const f = features[zone][stage];
    const n = (stage < 2 ? 2 : stage < 8 ? 3 : 4) - Number(f.includes("b"));
    for (let i = 0; i < budget; i++) {
      const blocks = 7 + Math.floor(rnd() * 8);
      const bag = ("SE*" + "m".repeat(n) + f + "#".repeat(blocks)).padEnd(64, ".").split("");
      for (let k = 63; k > 0; k--) {
        const j = Math.floor(rnd() * (k + 1));
        [bag[j], bag[k]] = [bag[k], bag[j]];
        if (bag[k] === "f") bag[k] = arrows[Math.floor(rnd() * 4)];
      }
      if (bag[0] === "f") bag[0] = "^";
      const raw = bag.join(""), b = read(raw);
      const solution = solve(b);
      if (!solution || solution.length < 4) continue;
      const plain = solve(b, b.start, false);
      const trace = [];
      let s = b.start;
      for (const key of solution) s = fly(b, s, dirs.indexOf(key), trace);
      const visited = trace.map(t => raw[t.p]).join("");
      const focus = ["", "^>v<", "a", "o", "kg", "i", "tu", "b"][zone];
      const used = new Set([...visited].filter(c => focus.includes(c))).size;
      const variety = new Set([...visited].filter(c => "aoi<>^vkgtu".includes(c))).size;
      let score = -Math.abs(solution.length - target) * 3 + Math.min(solution.length - plain.length, 4)
        + Math.min(2, used) * 3 + variety * 1.5 + Math.min(plain.length, target - 3) * 0.6;
      if (zone && !used) score -= 24;
      if (zone === 4 && !visited.includes("g")) score -= 18;
      if (plain.length < target * 0.52) score -= 9;
      if (score > high) {
        best = {raw, solution, plain, score};
        high = score;
      }
    }
    return best;
  }
  return {dirs, arrows, read, fly, replay, arrived, solve, generate, random, blocked, STAMP, KEY, TIDE};
})();
if (typeof module !== "undefined") module.exports = Wind;
