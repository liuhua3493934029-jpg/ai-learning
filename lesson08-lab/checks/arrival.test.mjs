import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {arrivalAt,ARRIVAL_END} from '../src/arrival.mjs';

test('curtain opens before station; door stays closed until the carriage stops',()=>{
  const start=arrivalAt(0), reveal=arrivalAt(2.25), end=arrivalAt(ARRIVAL_END);
  assert.equal(start.curtain,0);
  assert.equal(reveal.curtain,1);
  assert.ok(reveal.offset<0);
  let last=start.offset;
  for(let i=0;i<=Math.ceil(ARRIVAL_END*120);i++){
    const a=arrivalAt(i/120);
    assert.ok(a.offset>=last);
    if(a.door>0)assert.equal(Math.abs(a.offset),0);
    if(a.handover>0)assert.equal(a.door,1);
    last=a.offset;
  }
  assert.equal(end.door,1);assert.equal(end.handover,1);
  assert.equal(end.done,true);assert.equal(end.caption,'');
});

test('midpoint sampling is stateless, and skip has the same terminal state',()=>{
 const mid=arrivalAt(4.8);
 arrivalAt(ARRIVAL_END);
 assert.deepEqual(arrivalAt(4.8),mid);
 assert.deepEqual(arrivalAt(23),arrivalAt(ARRIVAL_END));
});
