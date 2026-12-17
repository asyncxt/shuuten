// node tests/check.cjs · 无需安装第三方依赖
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const files=["engine.js","maps.js","atlas.js","mailbag.js"];
const source=files.map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n");
const {Wind:W,MAPS,ATLAS,Bag}=vm.runInNewContext(source+"\n;({Wind,MAPS,ATLAS,Bag})");
const s=Bag.empty();
assert.equal(MAPS.length,96);
assert.equal(new Set(MAPS).size,96);
assert.equal(ATLAS.length,8);
assert.equal(new Set(ATLAS.flatMap(a=>a.pages.map(p=>p.split("|")[0]))).size,96);
let tested=0;
function checkMap(raw) {
  assert.equal(raw.length,64);
  assert.match(raw,/^[.#SEm*abikgtuo<>^v]+$/);
  for(const c of "SE*")assert.equal(raw.split(c).length,2);
  assert.ok([1,3].includes(raw.split("o").length));
  const b=W.read(raw),route=W.solve(b);
  assert.ok(b.letters>0&&b.letters<=4&&route);
  const direct=W.solve(b,b.start,false);
  assert.ok(direct.length<=route.length);
  assert.ok(W.arrived(b,W.replay(b,direct).at(-1)));
  const history=W.replay(b,route);
  assert.ok(W.arrived(b,history.at(-1)));
  assert.ok((history.at(-1)>>6)&W.STAMP);
  // 每一个中间停靠点都可以接续最优提示。
  for(let j=1;j<route.length;j++){
    assert.equal(W.solve(b,history[j]).length,route.length-j);
  }
  tested++;
  return route;
}
for(const [id,raw] of MAPS.entries()){
  assert.ok(Bag.open(s,id));
  const route=checkMap(raw);
  s.run={id,seed:0,moves:route.slice(0,-1)};
  assert.equal(Bag.unpack(Bag.pack(s)).run.moves,s.run.moves);
  s.records[id]=[route.length,route.length];
  assert.equal(Bag.score(id,s.records[id]),3);
  s.run=null;
}
assert.equal(Bag.mainNext(s),-1);
assert.equal(Bag.summary(s).perfect,96);
assert.equal(Bag.summary(s).stars,288);
s.skin=8;
const save=Bag.pack(s);
assert.equal(Bag.pack(Bag.unpack(save)),save);
assert.throws(()=>Bag.unpack(save.slice(0,-1)));
assert.throws(()=>Bag.unpack(Bag.pack({...s,run:{id:0,seed:0,moves:"Lx"}})));
assert.throws(()=>Bag.unpack(Bag.pack({...s,run:{id:0,seed:0,moves:"RU"}})));
assert.throws(()=>Bag.unpack(Bag.pack({...s,skin:99})));
assert.throws(()=>Bag.unpack(Bag.pack({...s,records:{"1":[2,0]}})));
for(let n=1;n<=60;n++){
  checkMap(Bag.chart(97,n).raw);
  checkMap(Bag.chart(96,20260100+Math.floor((n-1)/30)*100+(n-1)%30+1).raw);
}
console.log("OK ·",tested,"charts · 288 stars · resume, import & validation");
