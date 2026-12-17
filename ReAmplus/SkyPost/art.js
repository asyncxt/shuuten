"use strict";
// 云海画室。场景工作在低分辨率画布上，图章与棋子共用绘制工具。
const Art = (() => {
  const ink="#243750", white="#fff9e4", red="#ed5343", deep="#a63540", gold="#ffc34e", wood="#b06642";
  let ctx, colors;
  const round=Math.round;
  function box(x,y,w,h,c) {
    ctx.fillStyle=c;
    ctx.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,X,Y,c,width=1) {
    let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=n;i++) box(x+(X-x)*i/n,y+(Y-y)*i/n,width,width,c);
  }
  function oval(x,y,w,h,c) {
    for(let i=-h;i<=h;i++) {
      const r=round(w*Math.sqrt(1-(i/(h+.25))**2));
      box(x-r,y+i,r*2+1,1,c);
    }
  }
  function frame(x,y,w,h,c,edge=ink,b=1) {
    box(x+1,y,w-2,h,edge); box(x,y+1,w,h-2,edge);
    box(x+b,y+b,w-b*2,h-b*2,c);
  }
  function glint(x,y,r,c=white) {
    box(x-r,y,r*2+1,1,c); box(x,y-r,1,r*2+1,c);
    if(r>=3) box(x-1,y-1,3,3,c);
  }
  function letter(x,y,w,h,c=white) {
    frame(x,y,w,h,c,ink,1);
    line(x+1,y+2,x+w/2-1,y+h*.63,"#d17b45");
    line(x+w/2,y+h*.63,x+w-2,y+2,"#d17b45");
    box(x+Math.floor(w/2)-1,y+Math.floor(h/2),3,3,red);
  }
  function pine(x,y,n,shade=false) {
    const a=shade?"#2d5870":"#327269", b=shade?"#39778a":"#4d9a73", c=shade?"#58a49a":"#94cc65";
    box(x-1,y-n*.5,3,n/2,ink);
    for(let j=2;j>=0;j--) {
      const t=y-n+j*n*.21;
      for(let i=0;i<n*.4;i++) {
        const w=round(i*(.4+j*.11));
        box(x-w-1,t+i,w*2+3,1,a); box(x-w,t+i-1,w+1,1,b);
        if(i<n*.23) box(x-w,t+i-1,w*.7+1,1,c);
      }
    }
  }
  function island(x,y,w,h,mini=false) {
    const rand=Wind.random(w*119+h);
    for(let j=0;j<h;j++) {
      const a=Math.floor(w*(1-Math.pow(j/h,.8)*.73));
      box(x-a,y+j,a*2,1,mini?colors[6]:ink);
    }
    for(let j=-w+2;j<w-2;) {
      const v=Math.min(round(3+rand()*w/6),w-j-1);
      const d=round((1-Math.abs(j+v*.5)/w)*h*.85+h*(.1+rand()*.24));
      const a=rand();
      box(x+j-1,y,v+2,d,mini?colors[6]:ink);
      box(x+j,y,v,d-2,mini?colors[7]:a<.5?"#3b475d":"#545670");
      box(x+j,y+1,Math.ceil(v*.42),d*.8,mini?colors[6]:j<0?"#996b62":"#6a5b67");
      if(v>3) box(x+j,y+3,2,d*.44,mini?colors[7]:"#ce8c60");
      j+=v;
    }
    oval(x,y,w+1,Math.ceil(w*.12)+1,mini?colors[7]:ink);
    oval(x,y-1,w,Math.ceil(w*.115),colors[9]);
    for(let i=0;i<w*.5;i++) {
      const a=round(rand()*w*2)-w;
      const d=rand()*h*.35;
      box(x+a,y,round(rand()*2+1),d,colors[9]);
      if(d>4) box(x+a+1,y+d-3,2,2,colors[8]);
    }
    oval(x,y-2,w-1,Math.max(1,Math.ceil(w*.083)),colors[8]);
    for(let j=0;j<w*.3;j++) {
      const a=round(rand()*w*1.7-.85*w);
      box(x+a,y-3+rand()*2,rand()*4+1,1,rand()<.5?"#fff2a3":colors[9]);
    }
  }
  function roof(x,y,w,h) {
    for(let j=0;j<h;j++) {
      const a=round(w*(.27+.73*j/h));
      box(x-a-2,y+j,2*a+5,2,ink);
      box(x-a,y+j,a*2+1,1,j%4===3?deep:red);
      box(x-a,y+j,2,1,"#ffb25d"); box(x+a-3,y+j,4,1,deep);
    }
    box(x-w-1,y+h,2*w+3,2,ink);
  }
  function cottage(x,y,t) {
    frame(x-22,y-29,43,30,"#eda568",ink,2);
    box(x-20,y-25,32,23,"#ffe1a1");
    for(let i=0;i<4;i++) {
      const a=x-18+i*9;
      frame(a,y-15,7,10,"#407795");box(a+1,y-14,3,5,"#95e0e1");
      box(a-1,y-6,9,2,wood);
    }
    frame(x+10,y-50,7,21,wood,ink,2);
    frame(x+9,y-51,9,4,deep);
    roof(x,y-44,25,19);
    frame(x-12,y-34,24,36,white,ink,2);
    box(x+7,y-29,3,28,"#f4b46e"); box(x-10,y-30,18,3,"#efaf69");
    roof(x,y-48,15,16);letter(x-7,y-28,14,10);
    frame(x-6,y-15,12,16,"#459ba4",ink,2);
    box(x-3,y-12,6,4,"#a2e0e2");box(x+2,y-6,2,2,gold);
    frame(x-8,y-1,16,4,wood);
    box(x-1,y-65,2,18,ink);box(x-1,y-66,3,3,gold);
    for(let i=0;i<16;i++) {
      box(x+1+i,y-64+Math.sin(t*4+i*.39)*1.5,1,i>10?Math.max(2,8-(i-10)):8,red);
    }
    for(let j=0;j<4;j++) {
      const f=(j*.25+t*.2)%1;
      ctx.globalAlpha=.85*(1-f);
      oval(x+14+f*15,y-54-f*22,round(2+4*f),round(2+3*f),white);
    }
    ctx.globalAlpha=1;
  }
  function mill(x,y,t) {
    for(let j=0;j<28;j++){
      let a=Math.floor(4+j*.13);
      box(x-a-1,y-28+j,2*a+3,1,ink);box(x-a,y-28+j,2*a,1,"#ffdea0");
    }
    roof(x,y-37,8,9);frame(x-2,y-9,5,10,wood);
    y-=25;
    for(let j=0;j<4;j++) {
      const a=j*Math.PI*.5+t*.54, dx=Math.cos(a),dy=Math.sin(a);
      for(let k=2;k<=20;k++) {
        const X=x+dx*k,Y=y+dy*k;
        line(X,Y,X-dy*(k>7?4:0),Y+dx*(k>7?4:0),ink,2);
        if(k>8&&k<20) line(X-dy,Y+dx,X-dy*3,Y+dx*3,k%5===0?"#dd9658":white,1);
      }
    }
    oval(x,y,3,3,ink);oval(x,y,2,2,gold);
  }
  function cat(x,y,t,c=red) {
    // 护目镜、围巾和邮差帽
    for(let i=0;i<16;i++) {
      const dy=round(Math.sin(i*.49+t*6)*1.6);
      box(x-7-i,y+5+dy,1,4,i<10?c:deep);
      box(x-7-i,y+5+dy,1,1,"#ff8e4b");
    }
    frame(x-7,y+2,16,12,"#427a9c",ink,2);
    box(x-2,y+6,2,6,gold);
    frame(x-9,y+3,19,5,c);
    for(let j of [-1,1]){
      const u=x+7*j;
      for(let i=0;i<8;i++){
        let a=Math.floor(i*.53);
        box(u-a,y-13+i,2*a+2,1,ink);
        if(i>2) box(u-a+1,y-13+i,2*a,1,"#ffad83");
      }
    }
    oval(x,y-3,11,9,ink);oval(x,y-3,10,8,white);
    box(x-9,y-7,5,4,"#efa14e");box(x-8,y-4,2,2,"#efa14e");
    for(let j of [-1,1]){
      box(x+1+j*5,y-4,2,(t%4<.13)?1:3,ink);
      box(x+1+j*7,y,3,1,"#ff9c85");
    }
    box(x+1,y-1,2,1,ink);box(x,y,1,1,ink);box(x+3,y,1,1,ink);
    frame(x-6,y-15,14,6,"#38649a");frame(x-7,y-11,17,3,"#30405d");
    box(x,y-14,4,3,gold);
  }
  function ship(x,y,t,skin) {
    const [, ,c,d,e]=FLEET[skin];
    // 船身向右。气囊外轮廓逐行描绘，条纹沿椭圆收拢。
    for(let a of [-27,-15,16,27]) line(x+a,y-10,x+a*.62,y+24,ink,1);
    frame(x-48,y-24,19,9,d,ink,2);frame(x-47,y-2,20,8,c,ink,2);
    frame(x-54,y-15,18,14,c,ink,2);box(x-51,y-12,12,3,e);
    oval(x-55,y-8,2,round(2+Math.abs(Math.sin(t*15))*11),wood);
    oval(x-55,y-8,2,2,gold);
    for(let i=-21;i<=21;i++){
      const a=Math.sqrt(1-(i/21.5)**2), w=round(a*41);
      box(x-w-2,y+i-11,w*2+5,3,ink);
      box(x-w,y+i-11,w*2+1,1,i>11?d:c);
      for(let j of [-30,-13,12,29]){
        const b=round(a*j);
        box(x+b-round(a*4),y+i-11,round(a*9)+1,1,i>11?"#df9967":e);
      }
      if(i===9||i===10) box(x-w,y+i-11,w*2,1,d);
      if(i===-13) box(x-w+7,y+i-11,w*2-15,1,"#fff5c2");
    }
    box(x-21,y-28,18,2,white);box(x-24,y-26,8,1,white);
    oval(x,y-10,12,11,d);oval(x,y-11,11,10,ink);oval(x,y-11,10,9,gold);
    letter(x-7,y-16,15,10);
    frame(x-21,y+13,13,11,wood,ink,2);
    box(x-16,y+15,3,7,gold);
    cat(x+6,y+16,t,c);
    for(let i=0;i<12;i++){
      const a=24-Math.floor((i*i)/16);
      box(x-a-1,y+22+i,a*2+3,2,ink);
      box(x-a,y+22+i,a*2,1,i<3?gold:i<8?wood:"#7e4850");
    }
    for(let i of [-11,0,11]) {oval(x+i,y+28,3,3,ink);oval(x+i,y+28,2,2,"#8fe5ed")}
    frame(x-25,y+20,51,4,"#f19f4b");
    for(let i of [-12,7]) frame(x+i,y+18,5,4,white);
    frame(x-36,y+17,14,9,c,ink,2);box(x-34,y+20,5,2,e);
    line(x+18,y+20,x+18,y+36,ink);
    oval(x+18,y+36,3,3,ink); oval(x+18,y+36,2,2,gold);
  }
  function cloud(x,y,w,shade,seed) {
    const rand=Wind.random(seed);
    const bumps=[];
    for(let j=0;j<8;j++) {
      const r=Math.floor(w*(.075+rand()*.12)*(j<2||j>5?.65:1));
      bumps.push([x+round((j-4)*w*.104),y-round(r*(.22+rand()*.46)),r]);
    }
    for(let l=2;l>=0;l--) {
      const c=colors[Math.min(6,shade+l)];
      for(const [a,b,r] of bumps) oval(a+l*2,b+l*w*.03,r,round(r*.86),c);
      oval(x,y+w*.043+l*w*.02,round(w*.48),round(w*.067),c);
    }
  }
  // 先在整数像素网格画完整艘船，再整体近邻缩放，避免条纹接缝。
  let vessel;
  function drawShip(x,y,t,skin,scale){
    if(!vessel){
      vessel=document.createElement("canvas");vessel.width=120;vessel.height=86;
    }
    const base=ctx;
    ctx=vessel.getContext("2d");
    ctx.clearRect(0,0,120,86);
    ship(60,42,t,skin);
    ctx=base;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(vessel,round(x-60*scale),round(y-42*scale),round(120*scale),round(86*scale));
  }
  let layerCache=[];
  function landscape(w,h,z,menu) {
    layerCache=[];
    const rand=Wind.random(z+2747);
    for(let l=0;l<4;l++) {
      const canvas=document.createElement("canvas");
      canvas.width=w;canvas.height=h;
      const original=ctx;
      ctx=canvas.getContext("2d");
      if(!l) {
        for(let j=0;j<32;j++){
          const p=j/31*2, a=colors[Math.floor(p)],b=colors[Math.ceil(p)];
          const mix=[1,3,5].map(i=>round(parseInt(a.slice(i,i+2),16)*(1-p%1)+parseInt(b.slice(i,i+2),16)*(p%1)));
          box(0,j*h/36,w,h/36+2,"rgb("+mix+")");
        }
        const x=w*.82,y=h*.21,r=round(Math.min(w*.076,h*.11));
        for(let i=3;i>0;i--) {
          ctx.globalAlpha=.08*i;oval(x,y,r+4*i,r+4*i,"#fff9c8");
        }
        ctx.globalAlpha=1;oval(x,y,r,r,z===4||z===7?"#ffefdb":"#fff9bb");
        if(z===4||z===7) oval(x+r*.4,y-r*.3,r-3,r-3,colors[1]);
        for(let j=0;j<45;j++) {
          ctx.globalAlpha=rand()*.36;
          box(rand()*w,rand()*h*.74,rand()*36+3,1+rand(),white);
        }
        ctx.globalAlpha=1;
      } else {
        let x=0;
        while(x<w) {
          const size=round(h*(.18+rand()*.32)*(l===1?.62:1)),y=h*([0,.30,.66,.93][l]+(rand()-.5)*.27), seed=round(rand()*3000);
          for(let d of [-w,0,w]) cloud(x+d,y,size,3,seed);
          x+=size*(l===1?1.52:.59);
        }
        if(l===2){
          for(let i=0;i<w;i+=8) box(i,h*.8+Math.sin(i*.05)*3,8,h*.25,colors[5]);
        }
      }
      ctx=original;
      layerCache.push(canvas);
    }
    cacheKey=[w,h,z,menu].join("/");
  }
  let cacheKey="";
  function scene(canvas,z,mode,t,skin) {
    const r=canvas.clientWidth/canvas.clientHeight;
    if(!isFinite(r)||r<=0)return;
    const menu=mode==="home", portrait=r<.93;
    const h=round(Math.max(255,Math.min(460,portrait?242/r:322))),w=round(h*r);
    if(canvas.width!==w||canvas.height!==h) {canvas.width=w;canvas.height=h}
    ctx=canvas.getContext("2d");colors=ATLAS[z].sky;
    if(cacheKey!==[w,h,z,menu].join("/")) landscape(w,h,z,menu);
    function layer(l) {
      const x=round((t*[0,2,4,7][l])%w);
      ctx.drawImage(layerCache[l],-x,0); if(x)ctx.drawImage(layerCache[l],w-x,0);
    }
    layer(0);
    const rand=Wind.random(731);
    for(let i=0;i<58;i++) {
      const a=rand()*w,b=rand()*h*.65;
      if(Math.sin(t*1.6+i*1.3)>(z===4||z===7?-.3:.82)) glint(a,b,i%3===0?2:1);
    }
    layer(1);
    for(let i=0;i<7;i++){
      const a=w*(i*.175-.04), b=h*(.52+rand()*.23)+Math.sin(t+i)*1.4;
      const size=round(10+rand()*14);
      island(a,b,size,round(size*.83),true);
      for(let j=-1;j<=1;j++) pine(a+j*5,b-2,round(rand()*11)+8,true);
    }
    layer(2);
    const large=w>430;
    for(let i=0;i<5;i++) {
      const a=round((w*.2+t*6+i*9)%(w+40))-20,b=round(h*.2+Math.sin(t*.8+i)*3+i*3);
      for(let q of [-1,1]) line(a,b,a+q*3,b+round(Math.sin(t*4+i)*2)-1,colors[7]);
    }
    if(menu) {
      const y=portrait?h*.59:h*.73, x=portrait?w*.74:w*.78;
      const millX=portrait?w*.12:w*.53,millY=portrait?h*.51:h*.57;
      ctx.save();ctx.translate(round(millX),round(millY));ctx.scale(.82,.82);
      island(0,0,29,27);pine(13,0,17);mill(-4,-2,t);ctx.restore();
      island(x,y,portrait?47:69,portrait?35:60);
      pine(x+34,y-5,42,true);pine(x+43,y-4,28);pine(x-34,y-3,29);
      if(!portrait){pine(x+53,y-1,21);pine(x-48,y-4,19)}
      cottage(x,y-6,t);
      for(let j of [-1,1]) {
        for(let i=0;i<4;i++) box(x+j*(14+4*i),y-9,2,9,white);
        box(x+(j===1?13:-28),y-7,16,2,white);
      }
      for(let i=0;i<20;i++){
        const a=x+(rand()-.5)*83;
        box(a,y+rand()*4-3,2,2,i%2?red:gold);
      }
      const a=portrait?w*.39:w*.668, b=portrait?h*.391:h*.316;
      const scale=portrait?.89:large?1.36:1.12;
      drawShip(a+Math.sin(t*.67)*4,b+Math.sin(t*1.65)*3,t,skin,scale);
    }
    if(!menu&&large){
      island(w*.94,h*.71,34,36);mill(w*.94,h*.71-2,t);
      island(w*.045,h*.53,34,25);pine(w*.05,h*.53-2,36);pine(w*.028,h*.53-1,21);
    }
    layer(3);
    if(menu&&!portrait){
      island(1,h*.986,65,27);pine(12,h*.98,76,true);pine(34,h*.98,46);
      island(w-2,h*.975,60,29);pine(w-25,h*.97,62,true);pine(w-42,h*.97,37);
    }
    for(let j=0;j<19;j++) {
      const x=(rand()*w+t*(7+rand()*4))%w,y=(rand()*h+t*3+Math.sin(t+j)*3)%h;
      box(x,y,2,1,j%3?white:gold);
    }
  }
  // 棋子都画在 32 × 32 的透明底片上。
  const tiles=new Map();
  function tile(c,z=0,skin=0,open=false,variant=0) {
    const key=[c,z,skin,open,variant].join(",");
    if(tiles.has(key))return tiles.get(key);
    const cv=document.createElement("canvas");
    cv.width=cv.height=32;
    const old=ctx;ctx=cv.getContext("2d");
    colors=ATLAS[z].sky;
    switch(c) {
      case "#":
        island(16,16,13,11);
        if(variant%3===0) {pine(12,15,14);pine(20,15,9,true)}
        else if(variant%3===1) {pine(19,15,13,true);oval(11,13,4,3,colors[9]);box(10,11,2,2,gold)}
        else {oval(15,11,7,5,colors[7]);oval(12,10,5,4,colors[6]);pine(21,15,9)}
        break;
      case "E":
        island(16,24,14,6);
        frame(6,12,20,12,white,ink,1);roof(16,5,12,9);
        frame(13,17,6,7,open?gold:"#487ba0");box(9,17,2,3,wood);box(21,17,2,3,wood);
        box(15,0,1,6,ink);box(16,0,7,4,open?gold:red);box(17,1,4,2,white);
        letter(11,9,10,7);
        break;
      case "S": {
        const [, ,c,d,e]=FLEET[skin];
        oval(16,10,14,9,ink);oval(16,10,13,8,d);oval(16,9,13,7,c);
        oval(16,9,6,7,e);box(10,4,10,2,white);
        for(let x of [7,24]) box(x,16,1,9,ink);
        frame(6,23,20,6,wood);frame(9,28,14,3,d);box(9,24,14,2,gold);
        ctx.save();ctx.translate(15,21);ctx.scale(.55,.55);cat(0,0,2,c);ctx.restore();
        break;
      }
      case "m":case "b":
        for(let a of [1,24]){
          frame(a,10,7,6,white);frame(a+1,15,5,4,white);
        }
        letter(5,9,22,16,c==="m"?gold:open?"#59e3ff":"#8ba5b9");
        box(8,10,16,2,white);
        if(c==="b"&&!open){frame(16,15,9,9,white);frame(15,18,11,8,"#748ba8");box(20,20,2,4,ink)}
        break;
      case "*":
        for(let i=6;i<27;i+=4){box(6,i,20,3,ink);box(i,5,3,23,ink)}
        frame(7,6,18,21,white);box(9,8,14,17,"#fa6b73");
        for(const [i,row] of ["....#....","...###...","#########",".#######.","..#####..",".###.###.",".#.....#."].entries())
          [...row].forEach((a,j)=>{if(a==="#")box(10+j*1.4,11+i*1.6,2,2,"#ffed7d")});
        glint(25,6,3);break;
      case "a":
        for(let x=5;x<30;x+=6) frame(x,8,6,18,"#efad59");
        for(let y of [7,22])frame(3,y,27,4,wood);
        frame(11,11,12,11,ink);box(14,13,2,7,white);box(18,13,2,7,white);break;
      case "o":
        oval(16,16,14,14,ink);oval(16,16,13,13,"#a264ed");oval(16,16,10,10,"#ffcfff");oval(16,16,8,8,"#544497");
        glint(16,16,4);glint(24,7,3);glint(7,25,2);break;
      case "k":
        oval(16,21,13,7,ink);oval(16,20,12,6,wood);oval(16,16,11,8,ink);oval(16,15,10,7,gold);
        oval(13,14,4,4,ink);oval(13,14,2,2,gold);box(16,13,8,2,ink);box(21,13,2,5,ink);break;
      case "t":case "u":case "g": {
        const hue=c==="t"?"#4acbff":c==="u"?"#ff7276":gold;
        if(open) {
          for(let i=4;i<30;i+=6) for(let j of [3,27]){box(i,j,3,2,hue);box(j,i,2,3,hue)}
          glint(16,16,2,hue);
        }else{
          frame(3,3,26,26,ink);
          for(let i=6;i<27;i+=6){box(i,5,3,22,hue);box(i,6,1,19,white)}
          frame(4,12,24,9,hue);
          if(c==="g") {oval(16,15,2,2,ink);box(15,15,3,5,ink)}
          else for(let x=6;x<25;x++)box(x,15+Math.sin(x*.63)*2,1,2,ink);
        }
        break;
      }
      case "i":
        if(open) {
          frame(3,3,26,26,"#71b9e5",ink,2);frame(6,6,20,18,"#afefff","#e4ffff");
          line(8,15,15,8,white,2);line(14,16,21,9,white);line(16,20,22,14,white,2);
        } else {
          for(let j of [-1,0,1]) {
            let x=16+j*7,h=j===0?11:6;
            for(let i=-h;i<=h;i++){
              let a=round((h-Math.abs(i))*.5);
              box(x-a-1,16+i,2*a+3,1,ink);box(x-a,16+i,2*a+1,1,"#6fdcfc");box(x-a,16+i,a,1,"#ddffff");
            }
          }
          glint(21,6,3);
        }
        break;
      default:
        if(Wind.arrows.includes(c)) {
          ctx.save();ctx.translate(16,16);ctx.rotate(Math.PI/2*Wind.arrows.indexOf(c));
          oval(0,0,13,13,ink);oval(0,0,12,12,"#38bc96");oval(0,-1,10,10,"#52e4aa");
          for(let j=0;j<9;j++)box(-j,-9+j,j*2+1,1,ink);
          box(-3,-2,7,10,ink);ctx.restore();
        }
    }
    tiles.set(key,cv);ctx=old;return cv;
  }
  // 小幅风景邮票
  function stamp(canvas,id) {
    const z=Math.floor(id/12),i=id%12,r=Wind.random(id+24);
    canvas.width=80;canvas.height=60;
    ctx=canvas.getContext("2d");colors=ATLAS[z].sky;
    box(0,0,80,60,colors[1]);box(0,0,80,13,colors[0]);box(0,13,80,6,colors[5]);box(0,43,80,17,colors[2]);
    oval(12+r()*54,13+r()*12,9,9,"#fff5be");
    cloud(r()*80,34,64,3,id);cloud(r()*80,48,74,3,id+2);
    for(let j=0;j<6;j++)glint(r()*80,r()*31,1);
    island(40,49,36,16);
    pine(13,47,14+round(r()*23),true);pine(64,47,12+round(r()*22));
    if(i===0) {ctx.scale(.6,.6);cottage(67,73,1)}
    else if(i===4)mill(38,45,z);
    else if(i===9)drawShip(41,28,z,1+z,.66);
    else if(i===2 || i===11) {ctx.translate(40,31);ctx.scale(1.6,1.6);cat(0,0,2,FLEET[(z+i)%9][2])}
    else ctx.drawImage(tile(["S","m","S","*","a","b","o","i","k","m",ATLAS[z].glyph,"S"][i],z,z,true),21,8,38,38);
    box(2,55,76,1,white);
  }
  return {scene, tile, stamp, glint};
})();
