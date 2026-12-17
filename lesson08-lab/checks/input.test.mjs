import assert from 'node:assert/strict';
import test from 'node:test';
import {makeInput} from '../src/input.mjs';
class Surface extends EventTarget {
 capture=new Set();
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
 setPointerCapture(id){this.capture.add(id);}
 hasPointerCapture(id){return this.capture.has(id);}
 releasePointerCapture(id){this.capture.delete(id);}
}
function pointer(el,type,id,x,y){
 const e=new Event(type,{cancelable:true}); Object.assign(e,{clientX:x,clientY:y,pointerType:'touch',pointerId:id,button:0});
 el.dispatchEvent(e);
}
test('independent move/look/jump/ability pointers, cancel and focus cleanup',()=>{
 globalThis.window=new EventTarget();
 globalThis.document=new EventTarget();
 const [viewport,stick,jump,flow,rewind]=Array.from({length:5},()=>new Surface());
 const input=makeInput({viewport,stick,jump,flow,rewind});
 pointer(stick,'pointerdown',1,85,50);
 pointer(viewport,'pointerdown',2,300,300);
 pointer(viewport,'pointermove',2,329,347);
 pointer(jump,'pointerdown',3,50,50);
 pointer(flow,'pointerdown',4,50,50);
 let s=input.sample();
 assert.ok(s.x>.9);assert.ok(s.run);assert.equal(s.lookX,29);assert.equal(s.lookY,47);assert.ok(s.jump&&s.flow);
 s=input.sample();assert.equal(s.jump,false);assert.equal(s.lookX,0);assert.equal(s.flow,true);
 pointer(flow,'pointermove',4,200,200);
 assert.equal(input.sample().flow,true);
 pointer(flow,'pointercancel',4,200,200);
 assert.equal(input.sample().flow,false);
 pointer(rewind,'pointerdown',5,50,50);assert.equal(input.sample().rewind,true);
 window.dispatchEvent(new Event('blur'));
 s=input.sample();assert.equal(s.x,0);assert.equal(s.rewind,false);assert.equal(stick.capture.size,0);
 input.dispose();
});
test('cancelling a gesture clears only its pending inputs; a quick completed tap still jumps',()=>{
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 const [viewport,stick,jump,flow,rewind]=Array.from({length:5},()=>new Surface());
 const input=makeInput({viewport,stick,jump,flow,rewind});
 pointer(flow,'pointerdown',1,50,50);
 pointer(viewport,'pointerdown',2,50,50);pointer(viewport,'pointermove',2,74,72);
 pointer(jump,'pointerdown',3,50,50);
 pointer(viewport,'pointercancel',2,74,72);
 pointer(jump,'pointercancel',3,50,50);
 const result=input.sample();
 assert.equal(result.jump,false);assert.equal(result.lookX,0);assert.equal(result.lookY,0);
 assert.equal(result.flow,true);
 pointer(jump,'pointerdown',4,50,50);pointer(jump,'pointerup',4,50,50);
 assert.equal(input.sample().jump,true);assert.equal(input.sample().jump,false);
 input.dispose();
});
