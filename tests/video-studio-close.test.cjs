const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const F=require('../video-studio.js');
const source=fs.readFileSync(path.join(__dirname,'../video-studio.js'),'utf8');
const code=source.slice(source.indexOf('    async function saveDraftAndClose()'),source.indexOf('    async function inspectFile('));
function setup(){
  const original={guid:'test',draft:{scriptEditorText:'Edited text, not yet generated',media:[{name:'source.png'}],scenes:[]},attached:{kind:'url',url:'https://storage.googleapis.com/test/original.mp4'}};
  let tx,written,confirmation,closed=false,rendered=false,toasted='';
  const context={screen:'studio',current:original,records:new Map(),saving:false,job:null,validation:false,busyMedia:false,storageFailed:false,notice:'',noticeType:'secondary',studioModal:{inert:false},copy:structuredClone,reviewEligible:F.reviewEligible,$:()=>null,
    db:{transaction(){tx={objectStore:()=>({put:r=>{written=r}})};return tx}},
    setScreen:s=>{closed=s==='table'},render:()=>{rendered=true},toast:s=>{toasted=s},tell:msg=>{context.notice=msg},confirmAction:(...args)=>{confirmation=args}};
  vm.createContext(context);vm.runInContext(code,context);
  return {original,context,get tx(){return tx},get written(){return written},get confirmation(){return confirmation},get closed(){return closed},get rendered(){return rendered},get toasted(){return toasted}};
}
test('close offers only non-destructive confirmation; cancellation keeps draft open',()=>{
  const t=setup();t.context.requestStudioClose();
  assert.equal(t.confirmation[0],'Save your progress?');
  assert.equal(t.confirmation[2],'Save and close');assert.equal(t.confirmation[4],false);assert.equal(t.confirmation[6],'Keep editing');
  assert.equal(t.closed,false);assert.equal(t.written,undefined);assert.equal(t.context.current,t.original);
});
test('save and close waits for transaction completion, saving text, media and previous attachment',async()=>{
  const t=setup();t.context.requestStudioClose();const saving=t.confirmation[3]();
  assert.equal(t.closed,false);assert.equal(t.context.studioModal.inert,true);assert.deepEqual(t.written,{...t.original,draft:{...t.original.draft,inReview:false}});
  t.tx.oncomplete();await saving;assert.equal(t.closed,true);assert.equal(t.context.studioModal.inert,false);assert.equal(t.toasted,'Draft saved');
});
test('closing before rendering marks an eligible draft as in review automatically',async()=>{
  const t=setup();
  const d=F.newDraft({snippet:'Python',activity:'Lesson'});
  d.media=[{id:'img',type:'image',duration:5}];
  Object.assign(d,F.prepareNarration(d,{snippet:'Python'}),{scriptReady:true,voiceReady:true,renderReady:false,savedToGuid:false,inReview:false});
  t.context.current={guid:'review-test',draft:d,attached:null};
  const saving=t.context.saveDraftAndClose();
  assert.equal(t.written.draft.inReview,true);
  t.tx.oncomplete();await saving;
  assert.equal(t.context.current.draft.inReview,true);
  assert.equal(t.toasted,'Draft saved · In review');
});
test('closing after rendering does not mark the draft as in review',async()=>{
  const t=setup();
  const d=F.newDraft({snippet:'Python',activity:'Lesson'});
  d.media=[{id:'img',type:'image',duration:5}];
  Object.assign(d,F.prepareNarration(d,{snippet:'Python'}),{scriptReady:true,voiceReady:true,renderReady:true,savedToGuid:false,inReview:true});
  t.context.current={guid:'render-test',draft:d,attached:null};
  const saving=t.context.saveDraftAndClose();
  assert.equal(t.written.draft.inReview,false);
  t.tx.oncomplete();await saving;
  assert.equal(t.context.current.draft.inReview,false);
  assert.equal(t.toasted,'Draft saved');
});
test('failed or unavailable storage never closes the studio or discards previous attachment',async()=>{
  for(const mode of ['error','abort','unavailable']){
    const t=setup();if(mode==='unavailable')t.context.db=null;
    const saving=t.context.saveDraftAndClose();if(mode!=='unavailable')t.tx['on'+mode]();
    await saving;assert.equal(t.closed,false);assert.equal(t.rendered,true);assert.equal(t.context.studioModal.inert,false);assert.equal(t.context.storageFailed,true);assert.match(t.context.notice,/Could not save progress/);assert.deepEqual(t.context.current,t.original);
  }
});
test('active jobs are not interrupted by the close button',()=>{
  const t=setup();t.context.job={kind:'narration'};t.context.requestStudioClose();assert.equal(t.confirmation,undefined);assert.equal(t.closed,false);assert.match(t.context.notice,/current operation/);
});


const reviewCode=source.slice(source.indexOf('    async function setReview('),source.indexOf('    function validateURL('));
function setupReview(){
  const t=setup(),d=F.newDraft({snippet:'Python',activity:'Lesson'});
  d.media=[{id:'img',type:'image',duration:5}];
  Object.assign(d,F.prepareNarration(d,{snippet:'Python'}),{scriptReady:true,voiceReady:true});
  t.original.draft=d;
  Object.assign(t.context,{reviewEligible:F.reviewEligible,locked:()=>t.context.saving});
  vm.runInContext(reviewCode,t.context);
  return t;
}
test('mark for review commits only after storage success and keeps the previous video',async()=>{
  const t=setupReview();const pending=t.context.setReview(true);
  assert.equal(t.context.current.draft.inReview,false);
  assert.equal(t.context.studioModal.inert,true);
  assert.equal(t.written.draft.inReview,true);
  assert.deepEqual(t.written.attached,t.original.attached);
  t.tx.oncomplete();await pending;
  assert.equal(F.videoListStatus(t.context.current),'review');
  assert.equal(t.context.studioModal.inert,false);
  assert.equal(t.context.records.get('test'),t.context.current);
  assert.equal(t.closed,false);
  const unmark=t.context.setReview(false);t.tx.oncomplete();await unmark;
  assert.equal(F.videoListStatus(t.context.current),'present');
  assert.deepEqual(t.context.current.attached,t.original.attached);
});
test('failed review save preserves both the draft and attachment',async()=>{
  const t=setupReview();const pending=t.context.setReview(true);t.tx.onabort();await pending;
  assert.equal(t.context.current,t.original);
  assert.equal(F.videoListStatus(t.context.current),'present');
  assert.equal(t.context.studioModal.inert,false);
  assert.match(t.context.notice,/Could not update review status/);
});
test('narration alone cannot be marked for review',async()=>{
  const t=setupReview();t.original.draft.voiceReady=false;
  await t.context.setReview(true);
  assert.equal(t.written,undefined);
  assert.equal(F.videoListStatus(t.context.current),'present');
});

test('narration and timed voiceover complete independently, in order',()=>{
  const d=F.newDraft({snippet:'Python',activity:'Lesson'});d.media=[{id:'img',type:'image',duration:5}];
  const toasts=[];const context={...F,current:{draft:d},hasScript:F.hasScriptContent,settingsOpen:true,validatedUrl:'',scenePreviewId:'',pendingSeek:null,viewStep:0,railFocus:null,tell:()=>{},toast:msg=>toasts.push(msg)};
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('    function generateNarration('),source.indexOf('    async function setReview(')),context);
  assert.throws(()=>context.generateTimedVoiceover(),/Generate narration first/);
  context.generateNarration(F.prepareNarration(d,{snippet:'Python'}));
  assert.deepEqual(toasts,['Narration ready.']);
  assert.equal(F.scriptValid(d),true);assert.equal(d.voiceReady,false);assert.equal(d.renderReady,false);
  assert.equal(context.railFocus,2);assert.equal(context.viewStep,1);assert.equal(d.inReview,false);
  const script=d.scriptEditorText;
  context.generateTimedVoiceover();
  assert.deepEqual(toasts,['Narration ready.','Demo timed voiceover ready.']);
  assert.equal(d.voiceReady,true);assert.equal(d.renderReady,false);assert.equal(d.inReview,false);
  assert.equal(d.scriptEditorText,script);assert.equal(context.railFocus,3);assert.equal(context.viewStep,2);
});
