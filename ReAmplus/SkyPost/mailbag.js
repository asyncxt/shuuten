"use strict";
const Bag = (() => {
  const prefix="skypost.v1.", activeKey=prefix+"active";
  const empty = () => ({v:1,skin:0,records:{},read:[],days:[],far:0,run:null,updated:0,seconds:0});
  const mainNext = s => MAPS.findIndex((_,i)=>i%12<10 && !s.records[i]);
  const chapterOpen = (s,z) => z===0 || !!s.records[z*12-3];
  const open = (s,id) => {
    const j=id%12;
    if(j===0)return chapterOpen(s,id/12);
    if(j===10)return !!s.records[id-6];
    return !!s.records[id-(j===11?2:1)];
  };
  const optimum = MAPS.map(raw=>Wind.solve(Wind.read(raw)).length);
  const mark = (id)=>optimum[id]+(id<12?2:id<48?1:0);
  function score(id,rec) {
    return !rec?0:1+Number(rec[1]>0)+Number(rec[0]<=mark(id));
  }
  function summary(s) {
    let stars=0,stamps=0,perfect=0,side=0,full=0,clear=0;
    for(let z=0;z<8;z++) {
      let complete=true;
      for(let k=0;k<12;k++) {
        const id=z*12+k, r=s.records[id];
        if(r) {
          clear++;
          stars+=score(id,r);
          if(k>=10)side++;
          if(r[1]===optimum[id])perfect++;
        }
        if(r?.[1])stamps++;else complete=false;
      }
      if(complete)full++;
    }
    return {stars,stamps,perfect,side,full,clear,days:s.days.length,far:s.far,end:!!s.records[93],half:!!s.records[45]};
  }
  const daily=()=>{
    const d=new Date();
    return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
  };
  const cache=new Map();
  function chart(id,seed=0) {
    if(id<96)return {raw:MAPS[id],z:Math.floor(id/12),goal:mark(id),best:optimum[id]};
    const key=id+"-"+seed;
    if(cache.has(key))return cache.get(key);
    const date=id===96;
    const z=date?(seed*7)%8:Math.floor(Wind.random(seed*34853)()*Math.min(8,2+Math.floor(seed/3)));
    const k=date?seed%9:Math.min(11,Math.floor(seed/2));
    const map=Wind.generate((date?3721:6137)+seed*731,z,k,95,date?13:Math.min(24,8+Math.floor(seed/3)));
    const raw=map?.raw||MAPS[z*12+k];
    const best=Wind.solve(Wind.read(raw)).length;
    const result={raw,z,goal:best,best};
    cache.set(key,result);
    return result;
  }
  const invalid=()=>{throw Error("航册内容不完整或版本不兼容")};
  function num(n, max, min=0) {
    if(!Number.isSafeInteger(n)||n<min||n>max)invalid();
    return n;
  }
  function check(src) {
    if(src?.v!==1 || !src.records || Array.isArray(src.records)||typeof src.records!=="object")invalid();
    const s=empty();
    s.updated=num(src.updated,8640000000000000);
    s.seconds=num(src.seconds,1e10);s.far=num(src.far,1e7);
    for(const [k,a] of Object.entries(src.records)){
      const i=num(+k,95);
      if(String(i)!==k || !Array.isArray(a)||a.length!==2)invalid();
      const n=num(a[0],10000,1), m=num(a[1],10000);
      if(m && (m<n||m<optimum[i]))invalid();
      s.records[k]=[n,m];
    }
    for(const k of Object.keys(s.records))if(!open(s,+k))invalid();
    if(!Array.isArray(src.read)||!Array.isArray(src.days)||src.days.length>40000)invalid();
    s.read=[...new Set(src.read.map(x=>num(x,7)))];
    s.days=[...new Set(src.days.map(x=>num(x,99991231,10000101)))];
    s.skin=num(src.skin,FLEET.length-1);
    if(FLEET[s.skin][1]>summary(s).stars)invalid();
    if(src.run!==null) {
      const {id,seed,moves}=src.run;
      num(id,97);
      if(id<96 && (!open(s,id)||seed!==0))invalid();
      if(id===96)num(seed,99991231,10000101);
      if(id===97 && seed!==s.far+1)invalid();
      if(typeof moves!=="string"||moves.length>10000||/[^URDL]/.test(moves))invalid();
      const b=Wind.read(chart(id,seed).raw);
      if(Wind.arrived(b,Wind.replay(b,moves).at(-1)))invalid();
      s.run={id,seed,moves};
    }
    return s;
  }
  // 校验码只用于检测文本复制缺漏。恢复游戏时从头回放，不信任外部传来的棋盘。
  function hash(str) {
    let h=2166136261;
    for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);
    return (h>>>0).toString(16).padStart(8,"0");
  }
  function pack(s) {
    const data=JSON.stringify(s);
    return "SKYPOST-1-"+hash(data)+"\n"+data;
  }
  function unpack(str) {
    if(typeof str!=="string"||str.length>600000)invalid();
    const m=/^SKYPOST-1-([0-9a-f]{8})\s+([\s\S]+)$/.exec(str.trim());
    if(!m||hash(m[2])!==m[1])throw Error("校验失败，请完整复制两行存档文本");
    return check(JSON.parse(m[2]));
  }
  const memory={},unsaved=new Set();
  function get(key) {
    if(unsaved.has(key))return memory[key]??null;
    try {return localStorage.getItem(key)} catch{return memory[key]??null}
  }
  function put(key,value) {
    memory[key]=value;
    try {
      if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
      unsaved.delete(key);
      return true;
    } catch {unsaved.add(key);return false}
  }
  function read(slot) {
    const data=get(prefix+slot);
    if(data===null)return null;
    try{return unpack(data)}catch{return false}
  }
  const save=(slot,s)=>put(prefix+slot,s?pack(s):null);
  const setActive=n=>put(activeKey,String(n));
  const active=()=>[1,2,3,4].includes(+get(activeKey))?+get(activeKey):1;
  return {empty,mainNext,open,chapterOpen,score,summary,mark,daily,chart,pack,unpack,read,save,setActive,active,get,put,prefix};
})();
