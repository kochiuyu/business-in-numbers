'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const synthesis=fs.readFileSync('dist/course-review.html','utf8');
const equations=fs.readFileSync('dist/equation-guide.html','utf8');
assert.equal((synthesis.match(/data-review-slide/g)||[]).length,8);
for(const id of ['route','choose','inference','worked','threshold','compare','brief','next'])assert(synthesis.includes(`id="${id}"`),id);
for(const id of ['eq-1','eq-2','eq-3','eq-4','eq-5','eq-6','eq-7','eq-8','test-direction'])assert(equations.includes(`id="${id}"`),id);
for(const topic of ['Sampling variation','Design and model limits','Causation','one-sided test','a breach','upper tail','recommendation'])assert(synthesis.includes(topic),topic);
for(const phrase of ['p-value is a tail probability under the null model','Nonrejection does not prove','n−1 degrees of freedom','does not establish causation'])assert(equations.includes(phrase),phrase);
assert((equations.match(/class="katex-mathml"/g)||[]).length>=18,'MathML missing');
for(const page of ['index.html','regression.html','course-review.html','equation-guide.html']){
 const html=fs.readFileSync('dist/'+page,'utf8');
 assert(html.includes('href="course-review.html"'),page+' synthesis link');
 assert(html.includes('href="equation-guide.html"'),page+' equation link');
}
console.log('Course synthesis and equation guide structure passed.');

const home=fs.readFileSync('dist/index.html','utf8');
const index=JSON.parse(home.split('id="study-index">')[1].split('</script>')[0]);
assert(home.includes('id="study-query"'));
assert(synthesis.includes('id="flight-case"') && synthesis.includes('118 thousand'));
for(const [file,{classNumber:n}] of Object.entries(require('./src/lesson-roadmaps.json'))){
 const page=fs.readFileSync('dist/'+file,'utf8');
 const panel=page.split('data-revision="'+n+'"')[1].split('</details>')[0];
 const questions=[...panel.matchAll(/<fieldset data-check-key="(\d)">([\s\S]*?)<\/fieldset>/g)];
 assert.equal(questions.length,3,file);
 for(const [,key,body] of questions){
  assert(body.includes('value="'+key+'"'));
  assert.equal((body.match(/class="study-reason"/g)||[]).length,3);
  assert.equal((body.match(/<strong>Correct\.<\/strong>/g)||[]).length,1);
  assert.equal((body.match(/<strong>Try again\.<\/strong>/g)||[]).length,2);
  assert(body.includes('<div role="status" aria-atomic="true"></div>'));
  const target=body.match(/href="#([^"]+)"/)[1];
  assert(page.includes('id="'+target+'"'),target);
 }
 const slides=JSON.parse(page.split('data-presentation-config>')[1].split('</script>')[0]).slides;
 const expected=slides.map(s=>s.id||s.part+'--'+s.kind);
 const entries=index.filter(row=>row.file===file);
 assert.equal(entries.filter(row=>row.part==='revision-'+n && row.items.length===1 && !row.items[0][0]).length,1);
 const found=entries.filter(row=>row.part!=='revision-'+n).flatMap(row=>row.items.map(item=>item[0]));
 assert.deepEqual(found.sort(),expected.sort(),file);
 assert(index.some(row=>row.file==='equation-guide.html'&&row.part==='eq-'+n));
}
console.log('Revision checks, slide index, equation links and airline case passed.');
