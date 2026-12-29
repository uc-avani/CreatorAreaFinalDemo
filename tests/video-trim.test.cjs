const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {keptRanges}=require('../video-studio.js');
let n=0;function check(ok,label){assert.ok(ok,label);console.log('PASS '+label);n++}
let active, modal, closed, result, focus;
class Node{
  constructor(id='',tag=''){this.id=id;this.tag=tag;this.dataset={};this.children=[];this.events={};this.attrs={};this.style={setProperty:(k,v)=>this.style[k]=v};this.classes=new Set();this.classList={add:k=>this.classes.add(k),contains:k=>this.classes.has(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};this.hidden=false;this.disabled=false;this.readyState=1;this.currentTime=0;this.duration=10;this.error=null;this.paused=true;this.muted=false}
  set innerHTML(html){this.html=html;if(this===modal){for(const m of html.matchAll(/id="([^"]+)"/g))this.nodes[m[1]]=new Node(m[1]);const v=this.nodes['vs-trim-video'];v.parentElement=new Node();const bar=this.nodes['vs-filmstrip'];bar.start=new Node();bar.start.dataset.edge='start';bar.end=new Node();bar.end.dataset.edge='end';bar.frames=new Node()}}
  get innerHTML(){return this.html}
  set value(v){this._value=String(v)}get value(){return this._value||''}
  append(...v){this.children.push(...v)}replaceChildren(...v){this.children=v}
  setAttribute(k,v){this.attrs[k]=v}removeAttribute(){}
  addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
  emit(type,props={}){for(const fn of this.events[type]||[])fn({...props,target:props.target||this,preventDefault(){}})}
  querySelector(q){if(q==='.vs-filmstrip-frames')return this.frames;if(q==='[data-edge=start]')return this.start;if(q==='[data-edge=end]')return this.end;return this.nodes?.[q.slice(1)]}
  closest(q){return this.dataset.edge||this.id==='vs-trim-playhead'?this:null}
  focus(){focus=this.id;doc.activeElement=this}blur(){}
  contains(){return false}remove(){active=false}
  getBoundingClientRect(){return {left:0,width:100}}
  setPointerCapture(){}getContext(){return null}load(){}
  pause(){this.paused=true;this.emit('pause')}play(){this.paused=false;this.emit('play');return Promise.resolve()}
}
const doc={body:new Node(),activeElement:null,createElement(tag){const node=new Node('',tag);if(tag==='div'&&!active){modal=node;modal.nodes={};active=true}return node},getElementById(id){return active?(id==='vs-trim-modal'?modal:modal.nodes[id]):null},querySelectorAll(){return[]},querySelector(){return null}};
const context={window:{},document:doc,structuredClone,crypto:{randomUUID:()=>String(Math.random())},requestAnimationFrame:()=>1,cancelAnimationFrame(){},bootstrap:{Modal:{getOrCreateInstance(m){return {show(){m.emit('shown.bs.modal')},hide(){m.emit('hide.bs.modal');m.emit('hidden.bs.modal')},dispose(){}}}}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../video-trim.js'),'utf8'),context);
const api=context.window.VideoTrimEditor;
for(const t of [.15,.8,4.91,10,75,1800]){
  const ticks=api.timelineTicks(t);check(ticks[0]===0&&ticks.at(-1)===t&&ticks.every((v,i)=>!i||v>ticks[i-1])&&ticks.length<=6,'Readable ordered scale for '+t+'s');
}
check(api.tickLabel(120,1800)==='2:00'&&api.tickLabel(.25,1)==='0.25s','Adaptive short and long timestamp formatting');
check(api.displayDuration([{start:1.3455,end:3.6249}])==='2.27s','Rounded display duration reconciles with visible trim endpoints');
check(api.displayDuration([{start:1.3455,end:2.247},{start:2.752,end:3.6249}])==='1.77s','Displayed cut duration uses consistent rounded range boundaries');
check(api.tickLabel(4.91,4.91)==='4.91s','End tick shows the same hundredths as the source clock');
check(api.displayElapsed([{start:1.3455,end:2.247},{start:2.752,end:3.6249}],2.5)===.90,'Time inside removed middle range maps to the retained output boundary');
const media={type:'video',duration:10,start:1,end:9,cuts:[],width:1080,height:1920};
const studio={_focustrap:{activate(){},deactivate(){}}};
function open(mediaOverride=media){closed=false;result=null;api.open({media:mediaOverride,src:'blob:test',ranges:keptRanges,initial:1,studio,onApply:v=>result=v,onClose:()=>closed=true});return modal.nodes}
let nodes=open(), bar=nodes['vs-filmstrip'];
check(!modal.html.includes('>Timeline</span>')&&modal.html.includes('Kept')===false,'No redundant Timeline heading or hard-coded duration');
check(!nodes['vs-trim-kept']&&nodes['vs-trim-player-time'].textContent==='00:00.00 / 00:08.00','Preview clock shows edited time and duration without duplication');
check(modal.html.indexOf('vs-trim-player-group')<modal.html.indexOf('vs-trim-player-play')&&modal.html.indexOf('vs-trim-player-mute')<modal.html.indexOf('vs-trim-toolbar'),'Player controls are grouped before timeline tools');
check(!modal.html.includes('vs-trim-duration')&&modal.html.indexOf('vs-trim-hint')<modal.html.indexOf('vs-filmstrip'),'No separate duration field; compact helper text is in timeline toolbar');
check(nodes['vs-trim-masks'].children.some(el=>el.className==='vs-film-kept'),'Kept ranges have an explicit visual outline');
check(/id="vs-trim-player-play" class="btn btn-sm ib-mini-btn"/.test(modal.html)&&/id="vs-trim-player-mute" class="btn btn-sm ib-mini-btn"/.test(modal.html),'Transport reuses shared mini icon buttons');
check(/id="vs-trim-undo" class="btn btn-sm ib-mini-btn"[^>]*>.*?bi-arrow-return-left/.test(modal.html)&&/id="vs-trim-redo" class="btn btn-sm ib-mini-btn"[^>]*>.*?bi-arrow-return-right/.test(modal.html)&&!modal.html.includes('vs-trim-reset'),'Undo and Redo are minimal icon buttons and Reset is removed');
nodes['vs-trim-player-mute'].classList.add('ib-mini-btn');
nodes['vs-trim-player-mute'].onclick();
check(nodes['vs-trim-video'].muted&&nodes['vs-trim-player-mute'].attrs['aria-pressed']==='true'&&nodes['vs-trim-player-mute'].classList.contains('active'),'Mute updates actual media, pressed state and active appearance');
nodes['vs-trim-player-mute'].onclick();
check(!nodes['vs-trim-video'].muted&&nodes['vs-trim-player-mute'].attrs['aria-pressed']==='false'&&!nodes['vs-trim-player-mute'].classList.contains('active'),'Unmute restores actual media and default control state');
nodes['vs-trim-player-play'].onclick();
check(!nodes['vs-trim-video'].paused&&nodes['vs-trim-player-play'].attrs['aria-label']==='Pause','Play changes actual player state and label');
nodes['vs-trim-player-play'].onclick();
check(nodes['vs-trim-video'].paused&&nodes['vs-trim-player-play'].attrs['aria-label']==='Play','Pause restores the play action');
check(modal.html.includes('id="vs-trim-subtitle">Source 00:10.00<'),'Header subtitle shows the source duration');
check(modal.html.includes('for="vs-trim-start">In</label>')&&modal.html.includes('for="vs-trim-end">Out</label>'),'Precision inputs use In and Out labels');
check(nodes['vs-trim-start-time'].textContent==='00:01.00'&&nodes['vs-trim-end-time'].textContent==='00:09.00','In and Out timecodes match the current trim');
check(modal.html.indexOf('id="vs-trim-error"')>modal.html.indexOf('id="vs-trim-end-time"')&&modal.html.indexOf('id="vs-trim-error"')<modal.html.indexOf('id="vs-trim-removed"'),'Validation error sits directly under precision inputs');
check(!/vs-trim-(zoom|loop|step)/.test(modal.html),'No new trim controls beyond approved Undo and Redo');
check(nodes['vs-trim-undo'].disabled&&nodes['vs-trim-redo'].disabled&&nodes['vs-trim-apply'].disabled&&nodes['vs-trim-cut-row'].hidden,'Undo, Redo, Apply and cut controls start in correct state');
check(focus==='vs-trim-modal','Modal focus does not select a numeric input');
check(!nodes['vs-trim-saved-note'].hidden&&nodes['vs-trim-apply'].disabled,'Reopened trimmed source explains unchanged Apply state');
check(nodes['vs-trim-playhead-time'].textContent==='00:01.00','Playhead readout uses exact source time, not edited clock');
function pointer(kind,x,target=bar){bar.emit(kind,{button:0,clientX:x,pointerId:1,target})}
pointer('pointerdown',5);pointer('pointerup',5);
check(nodes['vs-trim-player-time'].textContent==='00:00.00 / 00:08.00 · Outside selection'&&nodes['vs-trim-playhead-time'].textContent==='00:00.50','Excluded source frame is identified and does not change trimmed duration');
pointer('pointerdown',20);pointer('pointerup',20);
check(nodes['vs-trim-video'].currentTime===2&&nodes['vs-trim-cut-row'].hidden&&nodes['vs-trim-player-time'].textContent==='00:01.00 / 00:08.00','Single click seeks on source timeline and updates edited time');
pointer('pointerdown',30);pointer('pointermove',50);pointer('pointerup',50);
check(!nodes['vs-trim-cut-row'].hidden,'Dragging inside filmstrip reveals contextual cut actions');
nodes['vs-trim-remove'].onclick();
const removedChip=nodes['vs-trim-removed'].children[0];
check(/bi-arrow-counterclockwise/.test(removedChip.innerHTML)&&!/bi-x/.test(removedChip.innerHTML)&&removedChip.attrs['aria-label']?.startsWith('Restore removed range'),'Removed range chip uses the restore affordance');
check(nodes['vs-trim-player-time'].textContent.endsWith(' / 00:06.00')&&nodes['vs-trim-cut-row'].hidden&&!nodes['vs-trim-undo'].disabled,'Removing a range updates retained duration and enables Undo');
nodes['vs-trim-undo'].onclick();
check(nodes['vs-trim-player-time'].textContent.endsWith(' / 00:08.00')&&nodes['vs-trim-apply'].disabled&&nodes['vs-trim-undo'].disabled&&!nodes['vs-trim-redo'].disabled,'Undo restores prior range, disables Apply, and enables Redo');
nodes['vs-trim-redo'].onclick();
check(nodes['vs-trim-player-time'].textContent.endsWith(' / 00:06.00')&&nodes['vs-trim-redo'].disabled&&!nodes['vs-trim-undo'].disabled,'Redo reapplies the undone range');
nodes['vs-trim-undo'].onclick();
nodes['vs-trim-start'].value='1.50';nodes['vs-trim-start'].onchange({target:nodes['vs-trim-start']});
check(nodes['vs-trim-redo'].disabled,'A new edit clears the redo stack');
nodes['vs-trim-undo'].onclick();
pointer('pointerdown',10,bar.start);pointer('pointermove',25,bar.start);pointer('pointerup',25,bar.start);
check(nodes['vs-trim-start'].value==='2.50'&&!nodes['vs-trim-apply'].disabled&&nodes['vs-trim-saved-note'].hidden,'Trim handle updates precise input, enables Apply and hides unchanged note');
check(nodes['vs-trim-start-time'].textContent==='00:02.50'&&nodes['vs-trim-start'].value==='2.50','In timecode follows the precise numeric value');
nodes['vs-trim-end'].value='8';nodes['vs-trim-end'].onchange({target:nodes['vs-trim-end']});
check(nodes['vs-trim-player-time'].textContent.endsWith(' / 00:05.50'),'Precise timing updates retained range');
nodes['vs-trim-end'].value='1';nodes['vs-trim-end'].onchange({target:nodes['vs-trim-end']});
check(!nodes['vs-trim-error'].hidden&&nodes['vs-trim-end'].value==='8.00','Invalid end time is rejected without changing edit');
nodes['vs-trim-apply'].onclick();check(closed&&result.start===2.5&&result.end===8&&media.start===1&&media.end===9,'Apply returns non-destructive edits and closes modal');
nodes=open();nodes['vs-trim-start'].value='2';nodes['vs-trim-start'].onchange({target:nodes['vs-trim-start']});
check(nodes['vs-trim-player-time'].textContent.endsWith(' / 00:07.00'),'Precise input edit updates retained duration');
modal.emit('hide.bs.modal');modal.emit('hidden.bs.modal');check(closed&&result===null&&media.start===1,'Cancel discards uncommitted edits');
nodes=open();bar=nodes['vs-filmstrip'];
bar.emit('keydown',{key:'ArrowRight',target:bar.start,shiftKey:false});
check(nodes['vs-trim-start'].value==='1.10','Keyboard nudges trim handles without pointer interaction');
nodes['vs-trim-video'].currentTime=3;
bar.emit('keydown',{key:'ArrowRight',target:nodes['vs-trim-playhead'],shiftKey:true});
check(!nodes['vs-trim-cut-row'].hidden,'Shift+arrow on source playhead selects a cut');
nodes['vs-trim-clear'].onclick();check(nodes['vs-trim-cut-row'].hidden&&focus==='vs-trim-playhead','Clearing cuts restores keyboard focus');
pointer('pointerdown',11,bar.start);pointer('pointermove',40,bar.start);pointer('pointercancel',40,bar.start);
check(nodes['vs-trim-start'].value==='1.10','Cancelled pointer drag restores its original trim');
modal.emit('hide.bs.modal');modal.emit('hidden.bs.modal');
const namedMedia={...media,name:'<img src=x>.mp4'};
nodes=open(namedMedia);
check(modal.html.includes('&lt;img src=x&gt;.mp4 · Source 00:10.00')&&!modal.html.includes('<img src=x>'),'Header subtitle includes the escaped source filename');
modal.emit('hide.bs.modal');modal.emit('hidden.bs.modal');
console.log(n+' trim logic and markup checks passed (simulated DOM, not browser visuals).');
