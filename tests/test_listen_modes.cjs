// Listen view modes (board/lesson-listen.js): opening Listen from Watch clicks the video's Read button to leave Watch;
// Listen's own capture listener (a Watch or Read click while listening means "back to Read") must not take that internal
// click for the reader leaving Listen. A real Read/Watch click while listening still returns to Read.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../board/lesson-listen.js'),'utf8');
const grab=name=>{const a=src.indexOf('\nfunction '+name+'(');assert(a>=0,name);const b=src.indexOf('\nfunction ',a+10);return src.slice(a,b);};
// the document click listener mount() installs, verbatim
const lo=src.indexOf("document.addEventListener('click',");assert(lo>0,'click listener');
const hi=src.indexOf('},true);',lo);assert(hi>lo);
const listener=src.slice(lo+"document.addEventListener('click',".length,hi+1);

function harness(){
  const cls=new Set(['lv-on']);
  const root={classList:{contains:c=>cls.has(c),add:c=>cls.add(c),remove:c=>cls.delete(c)}};
  const at=sel=>({closest:s=>s===sel?{dataset:{mode:'read'}}:null});
  let onClick=null;
  // the video's Read button: lesson-video.js leaves Watch, and the click reaches the document capture listener
  const readBtn={click(){ cls.delete('lv-watch'); onClick({target:at('.lv-modes [data-mode]'),preventDefault(){}}); }};
  const ctx={root,L:null,
    document:{querySelector:s=>s==='.lv-modes [data-mode="read"]'?readBtn:null},
    window:{scrollY:0,scrollTo(){}},requestAnimationFrame(){},paint(){},save(){},follow(){}};
  vm.createContext(ctx);
  vm.runInContext(grab('setMode'),ctx);
  onClick=vm.runInContext('('+listener+')',ctx);
  ctx.L={mode:'read',panel:{hidden:true},audio:{pause(){}},readY:0};
  return {ctx,cls,onClick,at};
}

// Watch -> Listen: Listen stays open and in charge (selected switch, active(), Space and arrows all read L.mode)
{ const {ctx,cls}=harness(); cls.add('lv-watch');
  vm.runInContext("setMode('listen')",ctx);
  assert.equal(ctx.L.mode,'listen','Listen mode survives the internal Read click');
  assert.ok(cls.has('ll-listen')&&!cls.has('lv-watch'),'Listen shown, Watch left');
  assert.equal(ctx.L.panel.hidden,false,'Listen panel visible'); }

// Read -> Listen: no click on the video at all
{ const {ctx,cls}=harness();
  vm.runInContext("setMode('listen')",ctx);
  assert.equal(ctx.L.mode,'listen'); assert.ok(cls.has('ll-listen')); }

// while listening, the reader's own Watch or Read click still closes Listen
{ const {ctx,cls,onClick,at}=harness(); cls.add('lv-watch');
  vm.runInContext("setMode('listen')",ctx);
  onClick({target:at('.lv-modes [data-mode]'),preventDefault(){}});
  assert.equal(ctx.L.mode,'read','a real video-switch click leaves Listen');
  assert.ok(!cls.has('ll-listen')); assert.equal(ctx.L.panel.hidden,true); }

console.log('listen modes: ok');
