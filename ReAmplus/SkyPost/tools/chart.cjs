// 用固定种子试航，挑出难度递增的地图。运行 node tools/chart.cjs 重新编排。
const fs = require("node:fs");
const path = require("node:path");
const W = require("../engine.js");
const port = [
`........
.#....E.
...#....
......*.
.#......
.S..m..#
...#....
........`,
`........
.#....#.
...m.*.#
..#.....
.m..#...
......E.
.S.#.##.
....#...`,
`..#...#.
..*.m..#
.#.#....
.....#..
.E....m.
##..#...
.S.m...#
...#....`];
const maps = [];
for (let z=0; z<8; z++) {
  const lengths = [];
  for(let k=0; k<12; k++) {
    const target = [6,7,8,9,9,10,10,11,12,13,15,17][k]+Math.round(z*1.35);
    let raw = z===0 && port[k] ? port[k].replace(/\s/g,"") : W.generate(11142+z*29527+k*172, z,k,600,target).raw;
    const b = W.read(raw);
    const best = W.solve(b), direct = W.solve(b,b.start,false);
    if(!best) { console.log("unreachable",z,k); process.exit(1) }
    if(!z && k<3) console.log(k,best,direct);
    lengths.push(direct.length+"/"+best.length);
    maps.push(raw);
  }
  console.log(z,lengths.join(" "));
}
fs.writeFileSync(path.join(__dirname,"../maps.js"),"// S 起点，E 邮局，m 普通信，* 邮票，# 山岩。每行一张 8 × 8 航图。\nconst MAPS = [\n"+maps.map((s,i)=>(i%12?"":"  // 第 "+(i/12+1)+" 章\n")+'  "'+s+'",').join("\n")+"\n];\n");
