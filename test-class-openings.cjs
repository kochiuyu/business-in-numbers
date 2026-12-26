'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {nodes,plans}=require('./scripts/lesson-roadmaps.cjs'),{data,render}=require('./scripts/activities.cjs');
const {opening,clarification}=require('./scripts/first-reading.cjs');
const {figure}=require('./scripts/learning-figures.cjs');
const {revisionPanel}=require('./scripts/revision.cjs');
const reference=require('./test-openings-reference.json');let checks=0;
const ok=(v,m)=>{checks++;assert.ok(v,m)},eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m)};
for(const [file,p] of Object.entries(plans)){
 const html=fs.readFileSync('dist/'+file,'utf8'),ns=nodes(html),has=(n,c)=>(n.attrs.class||'').split(/\s+/).includes(c);
 for(const retired of ['class="course-guide"','class="course-map"','class="reading-controls"','data-reading-mode','id="reading-status"','Your four practice challenges','How would you like to study?','Open all explanations','Close explanations','data-practice-progress'])ok(!html.includes(retired),file+' omits '+retired);
 const header=ns.find(n=>n.tag==='header'),hero=ns.find(n=>has(n,'hero')),strip=ns.find(n=>has(n,'course-strip'));
 eq(ns.filter(n=>has(n,'course-menu')).length,1,file+' one class menu');
 ok(header.end<=hero.start&&hero.end<=strip.start,file+' header, hero and study strip');
 eq(html.slice(hero.end,strip.start).trim(),'',file+' no setup panel between hero and lesson');
 eq(ns.filter(n=>has(n,'lesson-roadmap')).length,1,file+' one current class roadmap');
 eq(ns.filter(n=>has(n,p.partClass)).length,p.steps.length,file+' full step sequence');
 // Require each addition at its assigned step. Remove just those exact slots
 // to keep comparing every other byte with the original reviewed lessons.
 const original=ns.filter(n=>has(n,p.partClass)).map((node,i)=>{
  const id=p.steps[i].id;
  eq(node.attrs.id,id,file+' step number '+(i+1));
  let step=html.slice(node.start,node.end);
  if(id==='hypothesis-step-9'){
   const single='<strong>1</strong><small>minute saved</small>';
   eq(step.split(single).length,2,'One employee saved exactly one minute');
   // Compare the remaining seven pairs and every value with the original file.
   step=step.replace(single,'<strong>1</strong><small>minutes saved</small>');
  }
  // Five fixed Class 6 examples once echoed the first calculation verbatim.
  // Only reinstate that exact duplicate for the historical hash comparison.
  if(['hypothesis-step-2','hypothesis-statistic','hypothesis-step-4','hypothesis-pooled','hypothesis-tools'].includes(id)){
   const first=step.match(/<section class="c6-core"[^>]*>[\s\S]*?<ol><li>([\s\S]*?)<\/li>/)?.[1];
   ok(first && !step.includes('<p class="c6-takeaway">'+first+'</p>'),id+' has no duplicate calculation');
   step=step.replace(/(<section class="c6-core"[\s\S]*?<\/section>)(?=<\/section>)/,m=>m+'<p class="c6-takeaway">'+first+'</p>');
  }
  if(p.classNumber!==1 && i>0){
   const originalNote=html.match(new RegExp('<p class="c'+p.classNumber+'-reference-note">[^<]+</p>'))?.[0];
   ok(originalNote,'First step retains reference instructions '+file);
   const updated=clarification(id,p.classNumber);
   eq(step.split(updated).length,2,'Single subject-specific check in '+id);
   step=step.replace(updated,()=>originalNote);
  }
  for(const extra of [p.classNumber===1?'':opening(id),figure(id),i===p.steps.length-1?revisionPanel(p.classNumber,p.steps):''].filter(Boolean)){
   eq(step.split(extra).length,2,'Exactly one addition at '+id+' '+extra.slice(0,30));
   step=step.replace(extra,'');
  }
  return crypto.createHash('sha256').update(step).digest('hex');
 });
 eq(original,reference[file].step_sha256,file+' original headings, demonstrations, practice and explanations unchanged');
 eq(ns.filter(n=>has(n,'active-practice')).length,4,file+' four contextual activities retained');
 eq(ns.filter(n=>n.attrs['data-math']).length,reference[file].math_count,file+' all equations');
 eq(ns.filter(n=>n.tag==='details'&&has(n,'lesson')).length,reference[file].lesson_count,file+' all explanations');
 // Classes 5–8 now give the existing reading section the same Learn
 // anchor as Classes 2–4. Check the new target before comparing the old IDs.
 const newTarget=p.classNumber>=5 ? ns.find(n=>n.attrs.id==='lessons') : null;
 if(p.classNumber>=5){
  ok(newTarget && newTarget.tag==='section' && has(newTarget,'c'+p.classNumber+'-lessons'),file+' Learn targets the reading section');
  eq(ns.filter(n=>n.attrs.id==='lessons').length,1,file+' one Learn target');
 }
 const ids=ns.filter(n=>n!==newTarget && n.attrs.id && n.attrs.id!=='course-review-next' && n.attrs.id!=='revision-'+p.classNumber).map(n=>n.attrs.id).sort();
 eq(crypto.createHash('sha256').update(JSON.stringify(ids)).digest('hex'),reference[file].ids_sha256,file+' preserves every anchor outside the retired panel');
 for(const a of data().filter(a=>a.file===file)){
  ok(html.includes(render(a)),file+' complete question, feedback and answer '+a.id);
  const activity=ns.find(n=>n.attrs.id===a.id);let part=activity.parent,practice=false;while(part&&!has(part,p.partClass)){if(has(part,'visual-practice'))practice=true;part=part.parent;}
  ok(part&&practice,file+' practice still beside its concept '+a.id);
 }
 for(const n of ns.filter(n=>has(n,p.partClass)))ok(!('hidden'in n.attrs),file+' no-JS step remains readable');
 ok(html.includes('id="depth"'),file+' technical-depth control retained');
 ok(html.includes('answer on paper and open “Reveal worked answer”'),file+' no-JS practice instructions');
}
const intro=fs.readFileSync('dist/index.html','utf8');
for(const instruction of [
 'Open individual explanations and optional extensions when a step is unclear.',
 'The technical-depth switch reveals extra mathematics inside explanations.',
 'Try a different example without copying the steps.',
 'At the end of each class, try three revision questions.',
 'Follow the steps in order on your first visit.'
])ok(intro.includes(instruction),'Start-here guidance: '+instruction);
console.log(`Passed ${checks} concise-opening, preserved teaching, contextual practice and no-JavaScript assertions.`);
