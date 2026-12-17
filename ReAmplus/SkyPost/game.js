"use strict";
(()=>{
const $=sel=>document.querySelector(sel);
const app=$("#app"),topbar=$("#top"),pop=$("#popup"),sky=$("#sky");
const icons={
  book:"M4 4h7l1 2 1-2h7v16h-7l-1 1-1-1H4z M12 6v14 M7 8h2 M15 8h2",
  map:"M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15",
  back:"M21 12H3m8-8-8 8 8 8",
  right:"M9 5l7 7-7 7",left:"M15 5l-7 7 7 7",
  bag:"M4 3h13l4 4v14H3V3z M8 3v6h8V3 M7 21v-7h10v7",
  volume:"M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  music:"M9 17V5l12-2v13 M9 17a3 3 0 1 1-3-3h3 M21 15a3 3 0 1 1-3-3h3 M9 9l12-2",
  off:"M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M16 15l6-6",
  help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .4-1 2 M12 17v.2",
  x:"M5 5l14 14 M5 19 19 5",
  undo:"M8 4 2 10l6 6 M2 10h13q6 0 6 6v3",
  again:"M4 4v6h6 M4 10a8 8 0 1 1 2 8",
  hint:"M9 17v-2a7 7 0 1 1 6 0v2z M10 21h4",
  U:"M12 21V3m-8 8 8-8 8 8",D:"M12 3v18m-8-8 8 8 8-8",L:"M21 12H3m8-8-8 8 8 8",R:"M3 12h18m-8-8 8 8-8 8",
  hangar:"M2 10 12 3l10 7v11h-4V10H6v11H2z M7 14h10 M9 18h6",
  compass:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16 8l-2 6-6 2 2-6z",
  star:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  trophy:"M7 4h10v6a5 5 0 0 1-10 0z M12 15v5m-4 1h8 M7 6H3q0 7 5 7 M17 6h4q0 7-5 7",
  lock:"M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  clock:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2",
  check:"M3 12l6 6L21 6",
  mail:"M3 5h18v14H3z M3 6l9 7 9-7"
};
function icon(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
}
const pad=n=>String(n).padStart(2,"0");
const tile=(c,cl="",skin=0)=>'<canvas class="tile '+cl+'" data-c="'+(c===">"?"&gt;":c)+'" data-s="'+skin+'" aria-hidden="true"></canvas>';
const btn=(cmd,label,cl="",disabled=false,title="")=>'<button type="button" class="btn '+cl+'" data-do="'+cmd+'" '+(disabled?"disabled ":"")+(title?'aria-label="'+title+'" title="'+title+'"':"")+'>'+label+'</button>';
const pill=(cmd,label,hint)=>'<button class="pill '+(hint?"icon":"")+'" data-do="'+cmd+'" '+(hint?'aria-label="'+hint+'" title="'+hint+'"':"")+'>'+label+'</button>';
const stars=n=>'<span class="stars" aria-label="'+n+' 星">'+"<b>★</b>".repeat(n)+"<i>★</i>".repeat(3-n)+'</span>';
const stamp=(id,large=false)=>'<div class="post '+(large?"large":"")+'"><canvas data-post="'+id+'"></canvas></div>';
const page=id=>ATLAS[Math.floor(id/12)].pages[id%12].split("|");
const stage=id=>Math.floor(id/12)+1+"-"+(id%12<10?pad(id%12+1):id%12===10?"支线 A":"支线 B");
const audioLabel=()=>["静音","仅音效","音乐与音效"][Music.mode()];
let slot=Bag.active(), profile, view="home", zone=0, dry=false, damaged=false;
let flight=null, pending=null,noticeTimer=0, elapsed=0, lastAction=Date.now();
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
function loadProfile(n) {
  slot=n;const s=Bag.read(n);
  profile=s||Bag.empty();damaged=s===false;dry=damaged;
  zone=profile.run?Bag.chart(profile.run.id,profile.run.seed).z:homeZone();
  Bag.setActive(n);
}
function homeZone() {
  const next=Bag.mainNext(profile);
  return next<0?7:Math.floor(next/12);
}
function notify(msg) {
  let node=$("#toast");
  (pop.open?pop:document.body).append(node);
  node.textContent=msg;node.className="show";
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>node.className="",2900);
}
function persist(){
  profile.updated=Date.now();
  if(damaged||!Bag.save(slot,profile)){
    if(!dry)notify("浏览器无法保存，请在存档里导出文本备份");
    dry=true;
  }else dry=false;
}
function paint(root) {
  root.querySelectorAll("[data-c]").forEach(c=>{
    c.width=c.height=32;
    c.getContext("2d").drawImage(Art.tile(c.dataset.c,zone,+c.dataset.s,true),0,0);
  });
  root.querySelectorAll("[data-post]").forEach(c=>Art.stamp(c,+c.dataset.post));
}
function close(){
  if(pop.contains($("#toast")))document.body.append($("#toast"));
  if(pop.open)pop.close();
}
function modal(title,content,allowClose=true){
  if(pop.contains($("#toast")))document.body.append($("#toast"));
  pop.innerHTML='<div class="between"><h2 id="heading">'+title+'</h2>'+(allowClose?btn("close",icon("x"),"close","", "关闭"):"")+'</div><div class="stack">'+content+'</div>';
  pop.dataset.fixed=allowClose?"":"yes";
  paint(pop);
  if(!pop.open)pop.showModal();
  pop.scrollTop=0;
  pop.querySelector(".sun,button")?.focus({preventScroll:true});
}
pop.addEventListener("cancel",event=>{event.preventDefault();if(!pop.dataset.fixed)close()});
pop.addEventListener("click",e=>{
  if(e.target!==pop||pop.dataset.fixed)return;
  const b=pop.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
});
function bar(){
  const home=view==="home", play=view==="play";
  topbar.innerHTML=(home?'<a class="pill" href="../index.html">'+icon("back")+' ReAmplus</a>':pill(play?"leave":"home",icon("back")+(play?(flight.id<96?"航线图":"远航"):"回港")))+
    '<div class="group">'+(home||play?"":'<span class="pill">'+icon("star")+Bag.summary(profile).stars+'</span>')+
    pill("sound",icon(["off","volume","music"][Music.mode()]),audioLabel()+"，点击切换")+
    pill("help",icon("help"),"玩法说明")+pill("saves",icon("bag")+'<span>存档 '+pad(slot)+'</span>')+'</div>';
}
function render(mode,body){
  close();view=mode;document.body.dataset.view=mode;
  if(mode!=="play")flight=null;
  app.innerHTML=body;
  bar();paint(app);Music.zone(zone);
  window.scrollTo(0,0);
}
function home(){
  zone=profile.run?Bag.chart(profile.run.id,profile.run.seed).z:homeZone();
  const s=Bag.summary(profile), current=profile.run;
  render("home",`<section class="hero enter">
    <div class="brand"><h1>云海<em>邮差</em></h1><span class="ribbon">SKY ${tile("m")} POST</span></div>
    <div class="homebottom"><div class="menu">
      ${btn("start",tile("S","",profile.skin)+(current?"继续投递":s.end?"重访云海":s.clear?"继续旅程":"开始投递")+icon("right"),"start sun")}
      ${btn("map",icon("map")+"航线图")}${btn("album",icon("book")+"集邮册")}
      ${btn("hangar",icon("hangar")+"机 库")}${btn("far",icon("compass")+"远 航")}
    </div>
    <button data-do="saves" class="savehint ${dry?"warn":""}"><i></i>${damaged?"存档读取异常，请管理存档":dry?"临时游玩 · 请导出备份":"存档 "+pad(slot)+"　·　"+(s.clear||current?"已投递 "+s.clear+" / 96　·　★ "+s.stars:"自动保存")}</button></div>
  </section>`);
}
function nav(subtitle) {
  return `<div class="nav panel">${btn("prev",icon("left"),"icon",zone===0,"上一章")}<div><div class="title">${subtitle}</div>
  <button data-do="chapters" class="link"><h2>${ATLAS[zone].name} ⌄</h2></button></div>${btn("next",icon("right"),"icon",zone===7,"下一章")}</div>`;
}
function chapters(){
  modal("八片天空",'<div class="chapters">'+ATLAS.map((a,i)=>btn("chapter:"+i,(Bag.chapterOpen(profile,i)?pad(i+1):icon("lock"))+" "+a.name,zone===i?"sun":"")).join("")+'</div><small>完成一章的第 10 关即可进入下一片天空。支线不影响主线进度。</small>');
}
function map(){
  const points=[[8,18],[35,12],[64,18],[92,12],[92,49],[64,44],[35,52],[14,86],[46,83],[75,88],[7,48],[94,77]];
  const unlocked=Bag.chapterOpen(profile,zone);
  let n=0;
  const nodes=points.map(([x,y],j)=>{
    const id=zone*12+j,r=profile.records[id],can=Bag.open(profile,id);
    n+=Bag.score(id,r);
    const label=j<10?pad(j+1):j===10?"支 A":"支 B";
    return `<button class="stop ${j>=10?"side":""} ${id===Bag.mainNext(profile)?"next":""}" style="left:${x}%;top:${y}%" data-do="go:${id}" ${can?"":"disabled"} aria-label="${label} ${page(id)[0]} ${can?Bag.score(id,r)+"星":"未开放"}">
      <span class="node">${can?label:icon("lock")}</span>${stars(Bag.score(id,r))}${r?.[1]?tile("*"):""}</button>`;
  }).join("");
  const poly=points.slice(0,10).map(p=>p.join(",")).join(" ");
  render("map",`<section class="split route enter">${nav("第 "+(zone+1)+" 章　·　★ "+n+" / 36")}
    <div class="chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points="${poly}" stroke="#25496c" stroke-width="2.2" fill="none" stroke-linejoin="round"/>
      <polyline points="${poly}" stroke="#fff1b9" stroke-width=".9" stroke-dasharray="1 1.4" fill="none"/>
      <path d="M35 52 7 48M75 88 94 77" stroke="#ffeed2" stroke-width="1" stroke-dasharray="1 1.2" fill="none"/></svg>${nodes}</div>
    ${unlocked?"":'<div class="night">完成上一章第 10 关后开放</div>'}
    <div class="routefoot">${btn("story",icon("mail")+"来信","",!unlocked)}${btn("album",tile("*")+"集邮册")}${btn("rules",icon("help")+"机关")}</div>
  </section>`);
}
function story(z,begin=-1){
  const a=ATLAS[z];
  if(!profile.read.includes(z)){profile.read.push(z);persist()}
  modal(a.subject,'<div class="title">'+a.name+"　/　"+a.from+'</div><p class="letter">'+a.story+'</p>'+btn(begin<0?"close":"fly:"+begin,begin<0?"收好来信":"启航 "+stage(begin),"sun"));
}
function album(){
  const s=Bag.summary(profile);
  let gathered=0;
  let cells="";
  for(let k=0;k<12;k++){
    const id=zone*12+k, r=profile.records[id];
    if(r?.[1])gathered++;
    cells+='<button class="collect" data-do="post:'+id+'">'+(r?.[1]?stamp(id):'<div class="post locked">'+icon(r?"mail":"lock")+'</div>')+'<span>'+(r?page(id)[0]:stage(id))+'</span></button>';
  }
  render("album",`<section class="split sheet enter">${nav("集邮册　·　已收藏 "+s.stamps+" / 96")}
    <div class="panel stack"><div class="gallery">${cells}</div><small>带着粉色邮票投递，就能读到背面的短笺。点邮票可重访航线。</small>
    ${btn("reply",icon(gathered===12?"mail":"lock")+(gathered===12?"拆开来自"+ATLAS[zone].name+"的回信":"集齐本章邮票解锁回信　"+gathered+" / 12"),gathered===12?"sun compact":"compact",gathered!==12)}</div>
    <div class="actions">${btn("map",icon("map")+"航线图")}${btn("story",icon("mail")+"来信","",!Bag.chapterOpen(profile,zone))}${s.end?btn("ending","尾声","sun"):""}</div></section>`);
}
function post(id){
  const [name,note]=page(id),r=profile.records[id];
  modal(stage(id)+"　"+name,(r?.[1]?stamp(id,true)+'<p class="quote">'+note+'</p>':'<p>这枚邮票还在云海里。带着它飞进邮局，即可永久收藏。</p>')+
    (r?'<div class="center">'+stars(Bag.score(id,r))+' 最佳 '+r[0]+' 步　带票 '+(r[1]?r[1]+" 步":"—")+'</div>':"")+
    btn("go:"+id,Bag.open(profile,id)?"前往航线":"尚未开放","sun",!Bag.open(profile,id)));
}
function hangar(){
  const s=Bag.summary(profile);
  render("hangar",`<section class="split sheet enter"><div class="panel stack"><div class="between"><h2>飞艇机库</h2>${btn("badges",icon("trophy")+"勋章 "+badges.filter(b=>b[2](s)).length+"/10","compact sun")}</div>
  <small>累积星星即可解锁涂装，换装不消耗星星。所有飞艇的飞行方式相同。</small>
  <div class="fleet">${FLEET.map(([name,n],i)=>btn("skin:"+i,tile("S","big",i)+name+'<small>'+(n>s.stars?"★ "+n+" 解锁":profile.skin===i?"已装备":"换装")+'</small>',"skin "+(profile.skin===i?"sun":""),n>s.stars)).join("")}</div>
  <div class="between"><small>最短路线带票送达　${s.perfect} / 96</small><span class="tag">★ ${s.stars} / 288</span></div>
  <div class="meter"><span style="width:${s.stars/2.88}%"></span></div></div></section>`);
}
function medals(){
  const s=Bag.summary(profile);
  modal("飞行勋章",badges.map(([name,hint,met])=>'<div class="medal '+(met(s)?"earned":"")+'">'+icon(met(s)?"trophy":"lock")+'<div>'+name+'<br><small>'+hint+'</small></div></div>').join(""));
}
function far(){
  const today=Bag.daily(), stampDay=profile.days.includes(today);
  render("far",`<section class="split sheet enter"><div class="panel stack"><div class="between"><h2>每日航线</h2><span class="tag">${String(today).replace(/(....)(..)(..)/,"$1.$2.$3")}</span></div>
    <p>每天一条特别航线，按设备日期更新。今天飞往${ATLAS[Bag.chart(96,today).z].name}。</p>
    <small>累计投递 ${profile.days.length} 天　·　${stampDay?"今日已送达":"今日尚未送达"}</small>
    ${btn("go:96",stampDay?"再飞一次":"今日启航","sun")}</div>
    <div class="panel stack"><h2>无尽远航</h2><p>一路向前，风会带来新的岛屿与机关。完成一条，解锁下一条。</p>
    <small>已完成 ${profile.far} 条　·　远航单独计数，不影响主线集邮和星星。</small>
    ${btn("go:97","第 "+(profile.far+1)+" 程　"+icon("right"),"sea")}</div>
    ${profile.run?.id>=96?btn("start","继续上次远航"):""}</section>`);
}
function ruleLine(i) {
  const a=ATLAS[i];
  return '<div>'+tile(a.glyph)+'<p><b>'+a.rule+'</b><br>'+a.tip+'</p></div>';
}
function help(all=false) {
  const current=view==="play"?flight.board.cells:"";
  const show=["",/[<>^v]/,/a/,/o/,/k/,/i/,/[tu]/,/b/];
  const extra=ATLAS.map((_,i)=>i&&(all||show[i].test(current)||(!current&&i===zone))?ruleLine(i):"").join("");
  modal(all?"云海机关手册":"邮差入门",'<div class="rules">'+ruleLine(0)+
    '<div>'+tile("m")+'<p><b>收齐信件，再到邮局</b><br>信会自动收入邮包。没收齐时可直接飞过邮局，收齐后再经过就会停下。</p></div>'+
    '<div>'+tile("*")+'<p><b>每条航线有三颗星</b><br>送达、带上邮票、在目标步数内送达各一颗，可分次完成。没有步数上限，也可以直接过关。</p></div>'+
    extra+'</div><p>滑动、点方向键或点亮起的航迹即可飞行。键盘用方向键或 WASD，Z 撤回，R 重来，H 提示。提示优先找带票的路线，随时可用。</p><small>主线每章 10 关。第 5 关、第 10 关后各开一条支线。只在当前浏览器自动保存，请定期导出文本。</small>'+
    (all?"":btn("rules","查看全部机关"))+btn("close","知道了","sun"));
}

// 存档管理。覆盖确认之前不改动任何槽位。
function slotInfo(s){
  if(s===false)return "存档异常，可用备份恢复";
  if(!s)return "空存档";
  const stats=Bag.summary(s),h=Math.floor(s.seconds/3600),m=Math.floor(s.seconds/60)%60;
  return "送达 "+stats.clear+"/96　★ "+stats.stars+"　邮票 "+stats.stamps+"　"+(h?h+"时":"")+m+"分";
}
const profileAt=n=>n===slot&&!damaged&&(dry||profile.updated)?profile:Bag.read(n);
function saves(){
  let html='<small>四个存档位独立保存。清理浏览器数据或换设备之前，请先导出文本。</small>';
  if(dry)html+='<div class="danger">当前进度没有写入浏览器，请及时导出。</div>';
  for(let n=1;n<=4;n++){
    const s=profileAt(n), here=n===slot;
    html+='<div class="slot '+(here?"current":"")+'"><div><b>存档 '+pad(n)+(here?" · 当前":"")+'</b><br><small>'+slotInfo(s)+(s?.updated?"<br>"+new Date(s.updated).toLocaleString():"")+'</small></div><div class="actions">'+
      (here?btn("close","返回","sea"):btn("switch:"+n,s?"读取":"新旅程","sea",s===false))+
      btn("export:"+n,"导出","",!s)+btn("import:"+n,"导入")+btn("clear:"+n,"清空","danger",s===null)+'</div></div>';
  }
  modal("存档管理",html);
}
function activate(n) {
  loadProfile(n);home();
  notify("已切换至存档 "+pad(n));
}
function importBox(n) {
  pending=null;
  modal("导入至存档 "+pad(n),'<p>粘贴完整存档文本，或选择导出的 .txt 文件。</p><input id="file" type="file" accept=".txt,text/plain"><textarea id="data" spellcheck="false" placeholder="SKYPOST-1-…"></textarea><div id="result" role="alert"></div><div class="actions">'+btn("saves","取消")+btn("verify:"+n,"检查存档","sun")+"</div>");
  const file=$("#file"),output=$("#data"),message=$("#result");
  file.onchange=async()=>{
    const f=file.files[0];
    if(!f)return;
    if(f.size>600000){message.textContent="文件过大，请检查文件。";return}
    try{output.value=await f.text();message.textContent=""}catch{message.textContent="无法读取文件，请粘贴文字。"}
  };
}
function verify(n){
  try{pending=Bag.unpack($("#data").value)}catch(e){
    $("#result").textContent="未导入。"+(e instanceof SyntaxError?"存档格式错误。":e.message);
    $("#result").className="danger";return;
  }
  modal("确认导入存档 "+pad(n),'<strong>即将导入</strong><div class="quote">'+slotInfo(pending)+'</div><p class="danger">'+
    (profileAt(n)!==null?"此操作会覆盖该存档。建议先导出原来的进度。":"将写入空存档位并切换到此旅程。")+'</p><div class="actions">'+btn("saves","取消")+btn("replace:"+n,"确认导入","sun")+'</div>');
}
function replace(n,s){
  if(!Bag.save(n,s)){
    // 存储被禁用时导入仍能游玩，提示用户自行保存文本。
    activate(n);dry=true;home();notify("仅保存在本次页面中，请及时导出");return;
  }
  if(s||n===slot)activate(n);else saves();
  notify(s?"导入成功":"已清空存档 "+pad(n));
}
function exportBox(n){
  modal("导出存档 "+pad(n),'<p>请保留下面两行完整文字。更换设备后，选择任一存档位导入。</p><textarea readonly id="data" aria-label="存档文本"></textarea><div class="actions">'+btn("copy","复制文本","sun")+btn("download:"+n,"下载 .txt")+'</div>'+btn("saves","存档管理"));
  $("#data").value=Bag.pack(profileAt(n));
}
async function copy(){
  const t=$("#data");
  t.focus();t.select();t.setSelectionRange(0,t.value.length);
  try {
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(t.value);
    else if(!document.execCommand("copy"))throw Error();
    notify("已复制存档文本");
  }catch{notify("文本已选中，请长按或按 Ctrl+C 复制")}
}
function download(n) {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([$("#data").value],{type:"text/plain;charset=utf-8"}));
  a.download="SkyPost-"+pad(n)+"-"+Bag.daily()+".txt";
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function confirmClear(n) {
  modal("清空存档 "+pad(n)+"？",'<p>'+slotInfo(profileAt(n))+'</p><p class="danger">清空后无法撤销。其他存档不受影响。</p><div class="actions">'+btn("saves","取消")+btn("erase:"+n,"确认清空","danger")+'</div>');
}
function start(){
  if(damaged){saves();return}
  if(profile.run){launch(profile.run);return}
  const next=Bag.mainNext(profile);
  if(next>=0)request(next);else map();
}
function request(id,confirmed=false) {
  if(damaged){saves();return}
  if(id<96&&!Bag.open(profile,id))return;
  const seed=id===96?Bag.daily():id===97?profile.far+1:0;
  const current=profile.run;
  if(current?.id===id&&current.seed===seed){launch(current);return}
  if(current?.moves && !confirmed){
    modal("切换航线？",'<p>当前航线已飞行 '+current.moves.length+' 步。进入新航线会清除这段未完成的航迹，已赢得的星星和邮票都会保留。</p><div class="actions">'+btn("start","继续原航线")+btn("accept:"+id,"切换","sun")+"</div>");return;
  }
  if(id<96&&id%12===0&&!profile.read.includes(id/12)){
    if(flight?.won){zone=id/12;map()}
    story(id/12,id);return;
  }
  launch({id,seed,moves:""});
}
const moveNames=["上","右","下","左"];
function launch(run) {
  const {id,moves,seed}=run, chart=Bag.chart(id,seed);
  zone=chart.z;
  const b=Wind.read(chart.raw);
  flight={...chart,id,seed,board:b,hist:Wind.replay(b,moves),run,anim:null,paths:[],hint:-1,hover:-1,won:false,queue:-1,particles:[]};
  profile.run=run;persist();
  render("play",`<section class="play enter"><div class="board"><canvas id="field" width="512" height="512" aria-label="8 行 8 列的飞行航图，用方向键、滑动或点亮起的航迹飞行"></canvas></div>
  <div class="console"><section class="brief panel" id="brief"></section>
    <div class="moves">${btn("undo",icon("undo")+"撤回")}${btn("restart",icon("again")+"重来")}${btn("hint",icon("hint")+"提示","sun")}</div>
    <div class="dpad">${[0,3,2,1].map(i=>btn("dir:"+i,icon(Wind.dirs[i]),"sea",false,"向"+moveNames[i]+"飞")).join("")}</div>
    <div class="controltip">方向键 / WASD 飞行　·　Z 撤回　·　H 提示</div>
  </div></section>`);
  fieldEvents($("#field"));
  refresh();
  if(!moves.length&&((id<96&&id%12===0&&!profile.records[id]&&id>0)||id>=96)){
    const found=["",/[<>^v]/,/a/,/o/,/k/,/i/,/[tu]/,/b/];
    modal(id<96?"新机关 · "+ATLAS[zone].rule:ATLAS[zone].name,'<div class="rules">'+
      ATLAS.map((a,i)=>i&&found[i].test(b.cells)?ruleLine(i):"").join("")+(zone===0?ruleLine(0):"")+'</div>'+btn("close","开始飞行","sun"));
  }
}
const state=()=>flight.hist.at(-1);
function refresh(){
  const f=flight,s=state(),b=f.board;
  f.hint=-1;f.hover=-1;
  f.paths=[0,1,2,3].map(d=>{
    const path=[];
    const result=Wind.fly(b,s,d,path);
    return result<0?null:{path,result};
  });
  for(let i=0;i<4;i++){
    const el=$('[data-do="dir:'+i+'"]');
    el.disabled=!f.paths[i];el.classList.remove("on");
  }
  $('[data-do="undo"]').disabled=$('[data-do="restart"]').disabled=!f.run.moves;
  updateBrief(s>>6);
}
function updateBrief(bits,advice=""){
  const f=flight,b=f.board,n=f.run.moves.length,id=f.id;
  const count=(bits&b.all).toString(2).replace(/0/g,"").length;
  const title=id<96?stage(id)+"　"+ATLAS[zone].name:id===96?"每日航线 · "+f.seed:"无尽远航 · 第 "+f.seed+" 程";
  const name=id<96?page(id)[0]:ATLAS[zone].name;
  const r=profile.records[id];
  let mission=count===b.letters?"信件已收齐，飞过红顶邮局即可送达！":"收齐所有信件，再飞过红顶邮局。";
  if((bits&b.normal)===b.normal&&count<b.letters)mission="蓝信解锁了！取走它再飞向邮局。";
  if(id===0&&!n)mission="先向右飞，收下黄信。碰到山岩会自动停下。";
  if(id===0&&n===1&&(state()&63)===46)mission="向上飞，顺路拿到粉色邮票，再到红顶邮局！";
  if(id===1&&!n)mission="滑动或按方向键飞行，沿途会自动收信。";
  if(id===2&&!n)mission="碰到边界也会停。走错了可以撤回。";
  if(!f.paths.some(Boolean)&&!f.won)mission="无路可走，试试撤回或重来。";
  const a=ATLAS[zone];
  $("#brief").innerHTML=`<div><div class="title">${title}</div><h2>${name}</h2></div>
    <div class="stats"><span aria-label="已取信件">${tile(b.cells.includes("b")&&count===b.letters-1&&(bits&b.normal)===b.normal?"b":"m")}${count}/${b.letters}</span><span aria-label="邮票">${tile("*")}${bits&Wind.STAMP?"✓":"–"}</span><span>${n} 步</span></div>
    <div class="mission" role="status">${advice||mission}</div>
    <div class="goal"><span>★ 目标 ≤ ${f.goal} 步</span><span>${r?"最佳 "+r[0]+" 步":id<96?"不限步数":"带票最短 "+f.best+" 步"}</span></div>
    <button class="rule" data-do="help">${tile(a.glyph)}<small><b>${a.rule}</b>　${a.tip}</small></button>`;
  paint($("#brief"));
}
function move(d){
  const f=flight;
  if(!f||f.won||pop.open)return;
  if(f.anim){f.queue=d;return}
  if(!f.paths[d]){Music.play("error");updateBrief(state()>>6,"这边飞不动，试试亮起的方向。");return}
  if(f.run.moves.length>=10000){notify("航迹太长，请撤回或重来");return}
  const {path,result}=f.paths[d];
  const from=state();
  f.run.moves+=Wind.dirs[d];f.hist.push(result);f.hint=-1;
  f.anim={from,path,start:performance.now(),last:-1,interval:reduced?1:Math.min(88,485/path.length)};
  Music.play("go");
  if(Wind.arrived(f.board,result)){
    f.won=true;recordVictory(f);
  }
  persist();
}
function undo(all=false){
  const f=flight;
  if(!f||f.won||!f.run.moves)return;
  f.anim=null;f.queue=-1;f.particles=[];
  f.hist.length=all?1:f.hist.length-1;
  f.run.moves=f.run.moves.slice(0,f.hist.length-1);
  Music.play("undo");refresh();persist();
}
function hint(){
  const f=flight;
  if(!f||f.anim||f.won)return;
  let route=Wind.solve(f.board,state()), extra="含邮票";
  if(!route){route=Wind.solve(f.board,state(),false);extra="只送信，拿票需撤回"}
  if(!route){updateBrief(state()>>6,"当前位置无法送达，请撤回或重来。");Music.play("error");return}
  f.hint=Wind.dirs.indexOf(route[0]);
  f.hover=-1;
  updateBrief(state()>>6,"向"+moveNames[f.hint]+"飞，最快还需 "+route.length+" 步（"+extra+"）。");
  document.querySelectorAll(".dpad button").forEach(el=>el.classList.toggle("on",el.dataset.do==="dir:"+f.hint));
  Music.play("bell");
}
function leave(){
  if(flight.won){results();return}
  if(flight.id<96)map();else far();
}
function recordVictory(f){
  const {id,seed}=f,n=f.run.moves.length;
  const got=!!((state()>>6)&Wind.STAMP);
  f.got=got;
  const old=Bag.summary(profile);
  if(id<96){
    const r=profile.records[id]||[Infinity,0];
    profile.records[id]=[Math.min(r[0],n),got?Math.min(r[1]||Infinity,n):r[1]];
  }else if(id===96){
    if(!profile.days.includes(seed))profile.days.push(seed);
  }else profile.far++;
  profile.run=null;
  const stats=Bag.summary(profile);
  f.bonus=FLEET.filter(a=>a[1]>old.stars&&a[1]<=stats.stars).map(a=>a[0]+" 解锁");
  if(stats.full>old.full)f.bonus.push("集邮册收到了新的回信");
  badges.forEach(([name,,test])=>{if(test(stats)&&!test(old))f.bonus.push("勋章 · "+name)});
}
function results(){
  const f=flight,id=f.id,k=id%12, n=f.run.moves.length,got=f.got;
  f.anim=null;
  const main=id<96;
  const goals=[["送达",true],["邮票",got],[f.goal+" 步内",n<=f.goal]];
  const next=id===93?"ending":id===97?"go:97":!main?"far":k>=10?"map":"go:"+(id+(k===9?3:1));
  const label=id===93?"阅读尾声":id===97?"继续远航":!main?"返回远航":k>=10?"航线图":k===9?"下一章":"下一关";
  modal(main&&k===9?"第 "+(zone+1)+" 章 · 灯火亮起":"顺利送达！",`<div class="win stack">
    <div>${stars(goals.filter(g=>g[1]).length)}<p>飞行 ${n} 步　·　${got&&n===f.best?"带票最短航线！":"带票最短 "+f.best+" 步"}</p></div>
    <div class="row">${goals.map(([name,ok])=>'<span class="tag '+(ok?"hit":"")+'">'+(ok?"✓ ":"○ ")+name+'</span>').join("")}</div>
    ${main&&got?'<div class="quote"><div class="row">'+tile("*")+page(id)[0]+'</div>'+page(id)[1]+'</div>':main?'<small>本次未带邮票，之后可在航线图重飞。</small>':""}
    ${f.bonus.length?'<div class="night">'+f.bonus.join("　")+'</div>':""}
    ${main&&[4,9].includes(k)?"<small>支线 "+(k===4?"A":"B")+" 已开放，可从航线图前往</small>":""}
    ${btn(next,label+icon("right"),"sun")}
    <div class="actions">${main?btn("map",icon("map")+"航线图"):btn("home","回港")}${id!==97?btn("replay",icon("again")+"再飞一次"):""}</div></div>`,false);
  Music.play("finish");
}
function ending(){
  const s=Bag.summary(profile);
  modal("尾声 · 两只蓝瓷碗",stamp(93,true)+
    '<p class="letter">清晨，门铃只响了半声。你已经扑进了那条旧围巾里。\n\n窗台上多了一只蓝瓷碗。隔壁家的孩子探头问，明天还有人送信吗？\n\n“当然。”你们异口同声。\n\n风从门缝里钻进来，带着一点麦香，还有新的一天。</p>'+
    '<div class="night">主线完结　·　已收集 '+s.stamps+' 枚邮票</div><small>仍可回访所有航线、补全邮票与支线，或前往无尽远航。尾声可在集邮册重读。</small><div class="actions">'+btn("home","回港")+btn("album","集邮册","sun")+'</div>',false);
}

// 轨迹是实际模拟出来的逐格航迹。跳跃时不画穿越半张图的直线。
const px=p=>(p%8)*64+32, py=p=>Math.floor(p/8)*64+32;
function drawField(now,t){
  const f=flight,canvas=$("#field"),c=canvas.getContext("2d");
  c.imageSmoothingEnabled=false;
  let pos=state()&63,x=px(pos),y=py(pos),bits=state()>>6;
  let finish=false;
  if(f.anim){
    const a=f.anim, time=Math.max(0,now-a.start)/a.interval;
    const i=Math.min(a.path.length-1,Math.floor(time)),q=a.path[i],p=i?a.path[i-1]:{p:a.from&63,bits:a.from>>6};
    const frac=Math.min(1,time-i);
    bits=frac<.66?p.bits:q.bits;
    x=q.jump?px(frac<.5?p.p:q.p):px(p.p)+(px(q.p)-px(p.p))*frac;
    y=q.jump?py(frac<.5?p.p:q.p):py(p.p)+(py(q.p)-py(p.p))*frac;
    for(let j=a.last+1;j<=Math.floor(time-.66)&&j<a.path.length;j++){
      const el=a.path[j],before=j?a.path[j-1].bits:a.from>>6;
      if(before!==el.bits||el.jump){
        const cell=f.board.cells[el.p];
        Music.play(el.jump?"warp":cell==="*"?"stamp":cell==="m"||cell==="b"?"mail":"bell");
        if(!reduced)for(let k=0;k<12;k++)f.particles.push({x:px(el.p),y:py(el.p),age:now,angle:k*Math.PI/6});
      }
      a.last=j;
    }
    if(time>=a.path.length){
      f.anim=null;bits=state()>>6;
      if(f.won)finish=true;
      else refresh();
    }
  }
  c.clearRect(0,0,512,512);
  function line(x,y,X,Y,color,width){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function disc(x,y,r,color){
    c.beginPath();c.fillStyle=color;c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  for(let p=0;p<64;p++){
    c.fillStyle=(p+(p>>3))%2?"#ffffff19":"#ffffff0d";
    c.fillRect(px(p)-31,py(p)-31,62,62);
    c.fillStyle="#d4faf933";c.fillRect(px(p)-2,py(p)-2,4,4);
  }
  const focus=f.hint>=0?f.hint:f.hover;
  if(!f.anim&&!f.won)f.paths.forEach((walk,i)=>{
    if(!walk)return;
    const lit=focus===i, col=lit?"#ffed7a":"#c1f9fc92";
    let last=pos;
    for(const q of walk.path){
      if(!q.jump){
        if(lit){
          c.fillStyle="#ffed7a38";c.fillRect(px(q.p)-31,py(q.p)-31,62,62);
          line(px(last),py(last),px(q.p),py(q.p),"#ffe8685e",9);
        }
        for(let k=1;k<=4;k++)disc(px(last)+(px(q.p)-px(last))*k/4,py(last)+(py(q.p)-py(last))*k/4,lit?4:2.4,col);
      }
      last=q.p;
    }
    if(lit){
      c.strokeStyle=col;c.lineWidth=4;c.strokeRect(px(last)-28,py(last)-28,56,56);
    }
  });
  for(let p=0;p<64;p++){
    const cell=f.board.cells[p],item=f.board.items[p];
    if(cell==="."||cell==="S"||("bm*".includes(cell)&&(bits&item)))continue;
    const open=cell==="i"?!!(bits&item):cell==="E"?(bits&f.board.all)===f.board.all:cell==="b"?(bits&f.board.normal)===f.board.normal:!Wind.blocked(cell,item,bits);
    const image=Art.tile(cell,zone,0,open,cell==="#"?p%3:0);
    const lift="bm*o".includes(cell)?Math.round(2*Math.sin(t*3+p)):0;
    if(cell==="E"&&open||cell==="b"&&open)disc(px(p),py(p),29+2*Math.sin(t*5),"#ffdf7188");
    const n=cell==="#"||cell==="E"?64:cell==="*"?53:54;
    c.drawImage(image,Math.round(px(p)-n/2),Math.round(py(p)-n/2+lift),n,n);
  }
  for(const p of f.particles){
    const a=(now-p.age)/420,u=p.x+Math.cos(p.angle)*a*51,v=p.y+Math.sin(p.angle)*a*51;
    if(a<1)disc(u,v,4*(1-a),p.angle>3?"#fffba1":"#ffffff");
  }
  f.particles=f.particles.filter(p=>now-p.age<420);
  if(!f.anim&&!f.won)f.paths.forEach((walk,i)=>{
    if(!walk)return;
    const hi=i===focus || (f.id===0&&!f.run.moves&&i===1);
    c.save();c.translate(x,y);c.rotate(i*Math.PI*.5);
    const a=hi?38+Math.sin(t*6)*3:34;
    c.beginPath();c.moveTo(-10,-a+4);c.lineTo(0,-a-7);c.lineTo(10,-a+4);c.closePath();
    c.lineWidth=3;c.strokeStyle="#1c3954";c.stroke();c.fillStyle=hi?"#ffe451":"#fffbe3";c.fill();c.restore();
  });
  disc(x,y,29,"#fffbdfaa");disc(x,y,27,"#fff1ab");
  c.drawImage(Art.tile("S",zone,profile.skin),Math.round(x)-31,Math.round(y)-31+Math.round(Math.sin(t*4)),62,62);
  if(finish){updateBrief(bits);results()}
  else if(!f.anim&&f.queue>=0) {const d=f.queue;f.queue=-1;move(d)}
}
function fieldEvents(canvas){
  let down=null;
  function pick(e) {
    const f=flight;
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*512,y=(e.clientY-rect.top)/rect.height*512;
    const p=state()&63,dx=x-px(p),dy=y-py(p);
    if(Math.hypot(dx,dy)<19)return -1;
    const d=direction(dx,dy);
    if(Math.min(Math.abs(dx),Math.abs(dy))<32&&f.paths[d])return d;
    const q=Math.floor(x/64)+8*Math.floor(y/64);
    return f.paths.findIndex(w=>w?.path.some(s=>s.p===q));
  }
  function direction(dx,dy){return Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0}
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    down=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{if(e.pointerType==="mouse"&&!down&&!flight.anim)flight.hover=pick(e)};
  canvas.onpointerleave=()=>{if(flight)flight.hover=-1};
  canvas.onpointercancel=()=>{down=null};
  canvas.onpointerup=e=>{
    if(!down||!e.isPrimary)return;
    const dx=e.clientX-down[0],dy=e.clientY-down[1];
    down=null;
    const d=Math.hypot(dx,dy)>18?direction(dx,dy):pick(e);
    if(d>=0)move(d);else notify("从任意位置向上、下、左、右滑动");
  };
}
function dispatch(cmd) {
  const [act,p]=cmd.split(":"),n=Number(p);
  if(flight?.won&&flight.anim)return;
  switch(act) {
    case "close":close();break;
    case "home":home();break;
    case "leave":leave();break;
    case "help":help();break;
    case "rules":help(true);break;
    case "sound":Music.cycle();bar();notify(audioLabel());break;
    case "saves":saves();break;
    case "switch":activate(n);break;
    case "import":importBox(n);break;
    case "verify":verify(n);break;
    case "replace":if(pending)replace(n,pending);pending=null;break;
    case "export":exportBox(n);break;
    case "copy":copy();break;
    case "download":download(n);break;
    case "clear":confirmClear(n);break;
    case "erase":replace(n,null);break;
    case "start":start();break;
    case "go":request(n);break;
    case "accept":request(n,true);break;
    case "fly":launch({id:n,seed:0,moves:""});break;
    case "replay":launch({id:flight.id,seed:flight.seed,moves:""});break;
    case "map":map();break;
    case "album":album();break;
    case "far":far();break;
    case "prev":case "next":case "chapter":
      zone=act==="chapter"?n:zone+(act==="prev"?-1:1);
      if(view==="album")album();else map();break;
    case "chapters":chapters();break;
    case "story":story(zone);break;
    case "post":post(n);break;
    case "reply":modal(ATLAS[zone].name+"的回信",stamp(zone*12+11,true)+'<p class="letter">'+replies[zone]+'</p>'+btn("close","收好回信","sun"));break;
    case "ending":ending();break;
    case "hangar":hangar();break;
    case "skin":profile.skin=n;persist();hangar();Music.play("stamp");break;
    case "badges":medals();break;
    case "dir":move(n);break;
    case "undo":undo();break;
    case "restart":undo(true);break;
    case "hint":hint();break;
  }
}
document.addEventListener("pointerdown",()=>{Music.wake();lastAction=Date.now()});
document.addEventListener("click",e=>{
  const el=e.target.closest("button[data-do]");
  if(!el||el.disabled)return;
  if(!el.dataset.do.startsWith("dir"))Music.play("tap");
  dispatch(el.dataset.do);
});
document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  lastAction=Date.now();Music.wake();
  if(pop.open)return;
  if(e.key==="Escape"&&view!=="home"){e.preventDefault();flight?leave():home();return}
  if(!flight)return;
  const key=e.key.toLowerCase();
  const d={w:0,arrowup:0,d:1,arrowright:1,s:2,arrowdown:2,a:3,arrowleft:3}[key];
  if(d!==undefined){e.preventDefault();if(!e.repeat)move(d)}
  if(key==="z")undo();
  if(key==="r")undo(true);
  if(key==="h")hint();
});
setInterval(()=>{
  if(!document.hidden&&Date.now()-lastAction<120000&&flight&&!flight.won&&!pop.open){
    profile.seconds++;elapsed++;
    if(elapsed%20===0)persist();
  }
},1000);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden&&flight&&!flight.won)persist();
});
let prev=-1e6,prevSky=-1e6,lastView="";
function loop(now){
  const t=reduced?1:now/1000;
  const key=view+zone+":"+profile.skin;
  if(key!==lastView||now-prevSky>(reduced?750:65)){
    Art.scene(sky,zone,view,t,profile.skin);
    prevSky=now;lastView=key;
  }
  if(flight&&(flight.anim||now-prev>40)){drawField(now,t);prev=now}
  requestAnimationFrame(loop);
}
loadProfile(slot);home();
requestAnimationFrame(loop);
})();
