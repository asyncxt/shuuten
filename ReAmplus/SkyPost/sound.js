"use strict";
const Music=(()=>{
  let audio,master,last=0,note=0,zone=0;
  let mode=Number(Bag.get(Bag.prefix+"audio")??1);
  // 0 静音，1 音效，2 音乐与音效。首次操作后才创建声音。
  function wake(){
    if(!mode)return;
    try{
      if(!audio) {
        audio=new AudioContext();
        master=audio.createGain();master.connect(audio.destination);master.gain.value=.32;
      }
      if(audio.state==="suspended")audio.resume().catch(()=>{});
    }catch{}
  }
  function tone(k,at,duration,volume,type="sine"){
    if(!audio||!mode)return;
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+at;
    osc.type=type;osc.frequency.value=440*Math.pow(2,(k-69)/12);
    osc.connect(gain);gain.connect(master);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.start(t);osc.stop(t+duration+.05);
    osc.onended=()=>{osc.disconnect();gain.disconnect()};
  }
  const sound={
    tap:[74],go:[55,62],mail:[76,81,88],stamp:[81,85,88,93],bell:[84,79],
    undo:[69,64],finish:[62,66,69,74,78,81,86],warp:[63,70,75,82],error:[46,45]
  };
  function play(name){
    const notes=sound[name], step=name==="finish"?.104:.064;
    notes.forEach((n,i)=>tone(n,i*step,name==="tap"?.12:.47,.19,"triangle"));
  }
  const tunes=[
    [7,12,14,16,19,16,14,12,9,12,7,4,2,4,7,9],
    [4,7,11,14,16,19,23,21,19,16,14,11,9,7,4,2],
    [12,9,4,7,2,4,7,9,14,12,16,14,9,7,4,9],
    [0,7,12,16,14,9,12,19,16,21,19,14,12,7,4,7]
  ];
  setInterval(()=>{
    if(!audio||mode!==2||document.hidden||audio.currentTime<last)return;
    const root=55+[0,2,-3,5,-5,4,-2,0][zone], k=note%32;
    const tune=tunes[(zone+Math.floor(note/32))%4];
    if(k%8===0){
      const bass=root+[0,-3,-5,-7][k/8];
      tone(bass-12,0,2.9,.114);tone(bass-5,.2,2.1,.049);
    }
    if(k%2===0) tone(root+tune[k/2],0,1.4,.112);
    if(k%8===3||k%8===7)tone(root+12+tune[(k+zone)%16],0,.94,.045);
    note++;last=audio.currentTime+[.27,.245,.34,.3,.38,.31,.255,.37][zone];
  },65);
  function cycle(){
    mode=(mode+1)%3;Bag.put(Bag.prefix+"audio",mode);
    if(master) master.gain.value=mode?.32:0;
    wake();play("bell");
  }
  return {wake,play,cycle,mode:()=>mode,zone:z=>zone=z};
})();
