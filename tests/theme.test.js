const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const code=fs.readFileSync("journey-clock-v2.js","utf8");
function setup(hour,minute=0,second=0,storage=new Map(),blocked=false){
  let now=new Date(2026,11,29,hour,minute,second).getTime(), timer, delay;
  class Clock extends Date {
    constructor(...args){super(...(args.length?args:[now]));}
  }
  const handler={},attrs={},listeners={};
  const root={dataset:{},classList:{add(){}}};
  const button={hidden:true,addEventListener:(e,f)=>handler[e]=f,getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v};
  const reset={hidden:true,addEventListener:(e,f)=>handler.reset=f};
  const caption={textContent:""}, title={textContent:""}, description={textContent:""}, clockNode={textContent:"",getAttribute:k=>attrs["clock-"+k],setAttribute:(k,v)=>attrs["clock-"+k]=v};
  const doc={documentElement:root,readyState:"loading",visibilityState:"visible",
    querySelectorAll:q=>q==="[data-mood-cycle]"?[button]:q==="[data-mood-reset]"?[reset]:q==="[data-mood-label]"?[caption]:q==="[data-mood-title], #horizon-title"?[title]:q==="[data-local-clock]"?[clockNode]:q==="#horizon-desc"?[description]:[],
    addEventListener:(e,f)=>listeners[e]=f};
  const store={
    getItem:k=>{if(blocked)throw Error("blocked");return storage.get(k);},
    setItem:(k,v)=>{if(blocked)throw Error("blocked");storage.set(k,v);},
    removeItem:k=>{if(blocked)throw Error("blocked");storage.delete(k);}
  };
  vm.runInNewContext(code,{Date:Clock,document:doc,sessionStorage:store,window:{addEventListener:(e,f)=>listeners[e]=f},
    setTimeout:(fn,ms)=>{timer=fn;delay=ms;return 1;},clearTimeout:()=>{}});
  // First application occurs before content is ready, before the stylesheet.
  assert.ok(root.dataset.mood);
  listeners.DOMContentLoaded();
  return {root,button,reset,caption,title,description,clockNode,attrs,storage,handler,listeners,
    getDelay:()=>delay,clock:(h,m=0,s=0)=>{now=new Date(2026,11,29,h,m,s).getTime();timer();}};
}
for(const [h,m,expected] of [[0,0,"night"],[4,59,"night"],[5,0,"dawn"],[7,59,"dawn"],[8,0,"day"],[16,59,"day"],[17,0,"dusk"],[19,59,"dusk"],[20,0,"night"],[23,59,"night"]]){
  const app=setup(h,m);
  assert.equal(app.root.dataset.mood,expected);
  assert.equal(app.root.dataset.moodMode,"auto");
  assert.equal(app.button.hidden,false);
  assert.equal(app.title.textContent,({dawn:"Before the Light",day:"Winterlight",dusk:"The Violet Hour",night:"After the Storm"})[expected]);
  assert.match(app.attrs["aria-label"],/automatic/);
}
const app=setup(11);
for(const expected of ["dusk","night","dawn","day"]){
  app.handler.click();
  assert.equal(app.root.dataset.mood,expected);
  assert.equal(app.title.textContent,({dawn:"Before the Light",day:"Winterlight",dusk:"The Violet Hour",night:"After the Storm"})[expected]);
}
assert.equal(app.root.dataset.moodMode,"auto");
assert.equal(app.storage.size,0);
const preview=setup(11);
preview.handler.click();
assert.equal(preview.root.dataset.mood,"dusk");
assert.equal(setup(11,0,0,preview.storage).root.dataset.mood,"dusk");
preview.storage.delete("jg-mood-preview");preview.listeners.pageshow();assert.equal(preview.root.dataset.moodMode,"auto");
preview.handler.click();
preview.clock(17,0);
assert.equal(preview.root.dataset.moodMode,"preview");
const midnight=setup(4,59,59);
assert.equal(midnight.getDelay(),1000);
midnight.clock(5);
assert.equal(midnight.root.dataset.mood,"dawn");
midnight.clock(8);
assert.equal(midnight.root.dataset.mood,"day");
midnight.clock(17);
assert.equal(midnight.root.dataset.mood,"dusk");
midnight.clock(20);
assert.equal(midnight.root.dataset.mood,"night");
const blocked=setup(12,0,0,new Map(),true);
blocked.handler.click();
assert.equal(blocked.root.dataset.mood,"dusk");
assert.match(blocked.attrs["aria-label"],/preview/);
console.log("Local-clock boundaries, preview cycle, auto restoration, session reuse, and unavailable-storage fallback passed.");

const clockTest=setup(12,17,19);assert.equal(clockTest.getDelay(),1000);const oldText=clockTest.clockNode.textContent;assert.equal(oldText,new Date(2026,11,29,12,17,19).toLocaleTimeString([], {hour:"numeric",minute:"2-digit",second:"2-digit",timeZoneName:"short"}));clockTest.clock(12,17,20);assert.notEqual(clockTest.clockNode.textContent,oldText);clockTest.handler.click();assert.equal(clockTest.root.dataset.moodMode,"preview");clockTest.clock(12,19);assert.equal(clockTest.root.dataset.moodMode,"preview");assert.ok(clockTest.clockNode.textContent);console.log("Live clock refresh and manual preview independence passed.");

const story=setup(8);assert.match(story.description.textContent,/stands/);story.handler.click();assert.match(story.description.textContent,/sits/);story.handler.click();assert.match(story.description.textContent,/sleeps/);story.handler.click();assert.match(story.description.textContent,/cooking/);console.log("Four distinct story descriptions follow the actual mood.");

const resetTest=setup(12);assert.equal(resetTest.reset.hidden,true);resetTest.handler.click();assert.equal(resetTest.reset.hidden,false);assert.equal(resetTest.root.dataset.moodMode,"preview");resetTest.handler.reset();assert.equal(resetTest.root.dataset.moodMode,"auto");assert.equal(resetTest.root.dataset.mood,"day");assert.equal(resetTest.reset.hidden,true);assert.equal(resetTest.storage.size,0);console.log("Reset appears only when preview differs and restores automatic.");

