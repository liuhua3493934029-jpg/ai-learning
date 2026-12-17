import assert from 'node:assert/strict';
import test from 'node:test';
import {createTimeField} from '../src/time-field.mjs';
test('local tracks start stopped, keep their exact timestamp and resume, distant tracks do not advance',()=>{
 const f=createTimeField({radius:4});const p={x:0,y:0,z:0};
 f.register({id:'rain',position:p,length:.49,loop:true,initial:.44,sample(){}});
 f.register({id:'far',position:{...p,x:9},sample(){}});
 f.step(.04,p);assert.equal(f.get('rain').time,.44);
 f.step(.04,p,{flow:true});const a=f.get('rain').time;
 f.step(.04,p);assert.equal(f.get('rain').time,a);assert.equal(f.get('rain').direction,0);
 f.step(.04,p,{flow:true});assert.ok(f.get('rain').time<.05);
 assert.equal(f.get('far').time,0);
});
test('rewind beats flow only for the selected object, can pause and resume forward, occupancy can veto',()=>{
 const f=createTimeField({radius:4});const p={x:0,y:0,z:0};let occupied=false;
 f.register({id:'rain',position:p,sample(){}});
 f.register({id:'bridge',position:p,length:2,initial:1,reversible:true,sample(){},canSample:()=>!occupied});
 assert.equal(f.select('rain'),null);assert.equal(f.select('bridge'),'bridge');
 f.step(.05,p,{flow:true,rewind:true});
 assert.equal(f.get('bridge').time,.95);assert.equal(f.get('rain').time,.05);
 f.step(.05,p);assert.equal(f.get('bridge').time,.95);
 occupied=true;f.step(.05,p,{flow:true});assert.equal(f.get('bridge').time,.95);
 occupied=false;f.step(.05,p,{flow:true});assert.equal(f.get('bridge').time,1);
 f.step(.05,{...p,x:20},{rewind:true});assert.equal(f.get('bridge').time,1);
});
