import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bruynzeelById } from '../catalog-bruynzeel.js';
import { nicheSlots, nicheModels, compareNiche, validNichePlan, nichePreviewParts } from '../niches.js';

const tall = bruynzeelById['bz-tall-combi-600x2080'];
const tall700 = bruynzeelById['bz-tall-combi-600x1900'];
const oven = bruynzeelById['bz780-oven-base-600'];
const cabinet = bruynzeelById['bz780-base-door-600'];
const [refrigerator, combi] = nicheSlots(tall);
const combiPlan = { width: 560, depth: 550, bottom: 950, model: 'CM244RVS' };

test('only actual source niche heights appear and do not imply width/depth', () => {
  assert.deepEqual(nicheSlots(tall), [
    {id:'fridge', family:'refrigerator', heightMm:880},
    {id:'combi', family:'combi', heightMm:450},
  ]);
  assert.equal(nicheSlots(tall700)[0].heightMm,1020);
  assert.deepEqual(nicheSlots(oven), [{id:'oven', family:'oven', heightMm:600}]);
  assert.deepEqual(nicheSlots(cabinet),[]);
  assert.deepEqual(nicheModels(combi).map(model => model.model),['CM244RVS']);
  assert.ok(!nicheModels(refrigerator).some(model => model.model === 'CM244RVS'));
});

test('missing measurements stay missing; a height from the catalog is explicitly nominal', () => {
  const result = compareNiche(combi, {}, 'CM244RVS');
  assert.equal(result.status,'missing');
  assert.deepEqual(result.axes.width, {actualMm:null,source:'missing',requiredMm:560,status:'missing'});
  assert.deepEqual(result.axes.height, {actualMm:450,source:'nominal',requiredMm:450,status:'matches'});
  assert.equal(compareNiche(combi, {width:560, depth:550}).status,'missing');
  assert.equal(compareNiche(combi, {width:560, depth:550}, 'KCS5178').status,'missing');
});

test('compares documented exact dimensions and inclusive installation ranges, not exterior size', () => {
  assert.equal(compareNiche(combi, combiPlan).status,'matches');
  const measured = compareNiche(combi, {...combiPlan,height:451});
  assert.equal(measured.status,'out-of-range');
  assert.equal(measured.axes.height.source,'measured');
  assert.equal(compareNiche(combi, {...combiPlan,width:595}).status,'out-of-range');
  assert.equal(compareNiche(refrigerator, {}, 'KCS5178').status,'out-of-range');
  assert.equal(compareNiche(refrigerator,{width:570, height:1775,depth:560},'KCS5178').status,'matches');
  assert.equal(compareNiche(refrigerator,{width:571, height:1775,depth:560},'KCS5178').status,'out-of-range');
});

test('draws only user-entered offsets and width/depth; permits old and partially entered projects', () => {
  assert.equal(validNichePlan({}, cabinet),true);
  assert.equal(validNichePlan({nichePlan:{}}, cabinet),true);
  const partial = {nichePlan:{combi:{width:560,depth:550}}};
  assert.equal(validNichePlan(partial,tall),true);
  assert.deepEqual(nichePreviewParts(partial,tall),[]);
  const complete = {nichePlan:{combi:combiPlan}};
  assert.deepEqual(nichePreviewParts(complete,tall),[
    {slot:'combi', width:560, depth:550, height:450, bottom:950, heightSource:'nominal', model:'CM244RVS'},
  ]);
  const modelLess = {nichePlan:{oven:{width:560,depth:550,bottom:0,height:590}}};
  assert.equal(validNichePlan(modelLess,oven),true);
  assert.equal(nichePreviewParts(modelLess,oven)[0].heightSource,'measured');
});

test('rejects unknown slots, wrong model families, malformed measurements and overlap', () => {
  assert.equal(validNichePlan({nichePlan:{foo:{}}},tall),false);
  assert.equal(validNichePlan({nichePlan:{combi:[]}},tall),false);
  assert.equal(validNichePlan({nichePlan:{combi:{width:'560'}}},tall),false);
  assert.equal(validNichePlan({nichePlan:{combi:{model:'KCS5178'}}},tall),false);
  assert.equal(validNichePlan({nichePlan:{combi:{width:601}}},tall),false);
  assert.equal(validNichePlan({nichePlan:{combi:{bottom:1650}}},tall),false);
  assert.equal(validNichePlan({nichePlan:{fridge:{width:560,depth:550,bottom:70},combi:combiPlan}},tall),true);
  const overlapping = {nichePlan:{fridge:{width:560,depth:550,bottom:71},combi:combiPlan}};
  assert.equal(validNichePlan(overlapping,tall),false);
  assert.deepEqual(nichePreviewParts(overlapping,tall),[]);
});
