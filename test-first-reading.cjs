'use strict';

// Check the delivered course and its cross-links, not just the source lists.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const classes = require('./src/lesson-roadmaps.json');
const cues = require('./src/first-reading.json');
const examples = require('./src/worked-examples.json');
const questions = require('./src/revision-checks.json');
const guide = require('./src/equation-guide.json');
const {opening,clarification} = require('./scripts/first-reading.cjs');
const {figure,plots} = require('./scripts/learning-figures.cjs');
const read = file => fs.readFileSync('dist/' + file,'utf8');
const idOf = s => s.id || s.part+'--'+s.kind;
const pageIndex = html => JSON.parse(html.split('id="study-index">')[1].split('</script>')[0]);
const home = read('index.html');
const index = pageIndex(home);
const equations = read('equation-guide.html');
const guideTargets = new Map();
const allSlides = new Map();
const scenes = new Set(), interpretations = new Set();
const prompts = new Set(), clues = new Set(), leads = new Set(), parts = new Set();
assert.deepEqual(pageIndex(read('course-introduction.html')),index,'Both entrances have the same search');
assert.equal(guide.length,8);
assert.equal(questions.length,8);

for (const [page,{steps,classNumber:n}] of Object.entries(classes)) {
  const html = read(page);
  if (n>1) {
    assert.match(html, /<a href="#lessons">Learn<\/a>/);
    assert.match(html,new RegExp('<section (?=[^>]*id="lessons")[^>]*class="block c'+n+'-lessons"[^>]*>'));
    assert.equal((html.match(/\bid="lessons"/g)||[]).length,1,page+' has a single reading path');
    if (html.includes('>Explore</a>')) assert(html.indexOf('>Learn</a>')<html.indexOf('>Explore</a>'));
  }
  const {slides} = JSON.parse(html.split('data-presentation-config>')[1].split('</script>')[0]);
  const result = index.filter(row=>row.file===page);
  const order = slides.map(idOf);
  const lesson = new Set(steps.map(s=>s.id));
  const comparisons = n===3 ? 2 : 1;
  const shown = slides.filter(s=>s.kind==='illustration').map(s=>s.part);
  const written = [...html.matchAll(/<figure class="learning-figure" data-learning-figure="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(written).size,comparisons,'Shared figures in '+page);
  assert.equal(written.length,comparisons,'No duplicate figures in '+page);
  assert.deepEqual(shown,written,'Same figures and order in both views');
  for (const [i,{id}] of steps.entries()) {
    assert(!parts.has(id),id);
    parts.add(id);
    const group = slides.filter(s=>s.part===id);
    assert(group.length, 'No presentation for '+id);
    assert(result.some(row=>row.part===id),'Missing search route '+id);
    if (n===1) continue; // Class 1 has its own fourteen openings.
    const cue = cues[id];
    assert(cue.lead && html.includes(opening(id)),id);
    assert(!leads.has(cue.lead),'Repeated opening '+id);
    leads.add(cue.lead);
    if (i>0) {
      assert(html.includes(clarification(id,n)),id);
      const [question,reason] = cue.clarify;
      assert(question.endsWith('?') && reason.length>20,'Missing explanation '+id);
      assert(!clues.has(question),'Repeated clarification '+id);
      clues.add(question);
    }
    if ([4,5,6,8].includes(n)) {
      const predict = group.find(s=>s.id===id+'-predict');
      assert(predict && predict.notes && predict.notes===cue.notes,id+' notes');
      assert.equal(predict.line,cue.lead,id);
      assert.deepEqual(predict.points,cue.hints,id);
      assert.equal(new Set([predict.title,predict.context,predict.line,...predict.points]).size,5,id);
      for (const hint of predict.points) {
        assert(!prompts.has(hint),'Repeated prediction prompt '+id);
        prompts.add(hint);
      }
    }
  }
  for (const s of slides) {
    const id = idOf(s);
    assert(!allSlides.has(id),id);
    allSlides.set(id,s);
    if (s.format==='question') assert(s.notes?.length>30 && s.notes!==s.line,id+' question guidance');
    assert(lesson.has(s.part),page+'#'+s.part);
    if (s.readings) {
      assert.equal(s.kind,'scene',id);
      assert(!scenes.has(s.part),id);
      scenes.add(s.part);
      const start = html.indexOf('id="'+s.part+'"');
      const end = html.indexOf('<section class="c'+n+'-part"',start);
      const cues = html.slice(start,end<0?undefined:end);
      const buttons = [...cues.matchAll(/<button [^>]*data-c\d-visual=[^>]*data-view="([^"]+)"[^>]*>/g)];
      assert.equal(buttons.filter(m=>m[0].includes('aria-pressed="true"')).length,1,id);
      assert.deepEqual(buttons.map(m=>m[1]).sort(),Object.keys(s.readings).sort(),id);
      for (const message of Object.values(s.readings)) {
        assert(message.length>40 && message.length<=150 && !/[<>]/.test(message),id);
        assert(!interpretations.has(message),'Duplicate chart text '+id);
        interpretations.add(message);
      }
    }
    if (s.kind==='graphic' && s.visual?.plot) {
      const {svg,plot,title,read} = s.visual;
      assert(title && read && svg === plots[plot](),id);
      assert.match(svg, /^<svg [^>]*role="img" aria-label="[^"]+"/);
      assert(!/<script|<foreignObject|\son\w+=|\shref=|\sid=/.test(svg),id+' inert plot');
    }
    if (s.kind==='illustration') {
      const shared = figure(s.part);
      assert(shared && html.includes(shared),id);
      if (shared.includes('<svg')) assert.match(shared,/<svg [^>]*role="img" aria-label="[^"]+"/);
      else assert.match(shared,/<table>.*scope="col".*scope="row".*<\/table>/s);
      assert(!/\sid="/.test(shared),'No duplicate IDs on shared figure '+id);
    }
    if (s.lineHtml) {
      assert(!/NaN|undefined|katex-error|Infinity/.test(s.lineHtml),id);
      for (const [,tex] of s.lineHtml.matchAll(/<annotation encoding="application\/x-tex">([^<]+)<\/annotation>/g)) {
        if (tex.includes('\\frac')) assert.match(tex,/^\\displaystyle /,id+' readable fractions');
      }
    }
  }
  for (const item of examples.filter(e=>order.includes(e.id))) {
    const original = order.indexOf(item.after);
    const position = order.indexOf(item.id);
    assert(original!==-1 && position>original,item.id);
    assert.equal(slides[original].part,slides[position].part,item.id);
    assert.equal(slides[position].notes,item.notes,item.id);
    if (item.lineTex) assert.match(slides[position].lineHtml,/<math\b/,item.id);
  }
  const checks = questions[n-1];
  assert.equal(checks.length,3);
  assert.equal(new Set(checks.map(q=>q.prompt)).size,3);
  for (const q of checks) {
    assert(lesson.has(q.part),q.part);
    assert([0,1,2].includes(q.answer));
    assert.equal(new Set(q.options.map(o=>o[0])).size,3,q.prompt);
    assert.equal(new Set(q.options.map(o=>o[1])).size,3,q.prompt);
    assert(q.options.every(([,why])=>why.length>=30),q.prompt);
  }
  const group = guide[n-1];
  assert.equal(group.href,page);
  assert.equal(group.items.length,3);
  for (const {id,step,tex,condition,meaning,worked} of group.items) {
    assert(lesson.has(step),id);
    assert(condition && meaning && tex.length && worked,id);
    const target = 'eq-'+id;
    assert(!guideTargets.has(target));
    guideTargets.set(target,step);
    const card = equations.split('class="equation-card" id="'+target+'">')[1]?.split('</article>')[0];
    assert(card?.includes('href="'+page+'#'+step+'"'),id);
    assert.equal((card.match(/<math\b/g)||[]).length,tex.length+1,id+' formula and example');
    assert.equal((card.match(/<annotation encoding="application\/x-tex">\\displaystyle /g)||[]).length,tex.length+1,id+' uses full-sized fractions');
    assert(card.includes('class="equation-condition"'),id);
    assert(index.some(row=>row.file==='equation-guide.html' && row.items.some(t=>t[3]===target)),target);
  }
}
assert.equal(parts.size,122);
assert.equal(leads.size,Object.keys(cues).length);
assert.equal(clues.size,101);
assert.equal(prompts.size,128);
assert.deepEqual([...scenes].sort(),Object.keys(require('./src/scene-readings.json')).sort());
assert.equal(interpretations.size,144);
assert.equal(new Set(examples.map(e=>e.id)).size,examples.length);
for (const example of examples) assert(allSlides.has(example.id),'Unreachable example '+example.id);
assert(guideTargets.size===24 && !equations.includes('katex-error'));
for (const {file,part,items} of index) {
  const html=read(file);
  for (const [id,,,target] of items) {
    assert(html.includes('id="'+(target||part)+'"'),file+'#'+(target||part));
    if (id) assert.equal(allSlides.get(id)?.part,part,id);
  }
}
console.log('Checked '+parts.size+' steps, '+allSlides.size+' slides, '+examples.length+' examples, '+guideTargets.size+' equations and all search targets.');

// Run the shipped search against its real index without a network service.
function createSearch() {
  const input = {addEventListener(type,fn){if(type==='input') this.changed=fn;}};
  const status = {};
  const results = {replaceChildren(){this.rows=[];}, append(row){this.rows.push(row);}};
  const box = {querySelector(s){return {input,ul:results,'[role=status]':status}[s];}};
  const document = {
    getElementById(id){return id==='study-index' ? {textContent:JSON.stringify(index)} : null;},
    querySelector(s){return s==='.study-search'?box:null;},
    createElement(){return {links:[],setAttribute(){},append(a){this.lastChild=a;this.links.push(a);}};}
  };
  const script = home.match(/<script src="(study\.[0-9a-f]{16}\.js)"/)[1];
  vm.runInNewContext(read(script),{window:{addEventListener(){}},document});
  return text => {
    input.value=text;
    input.changed();
    assert(results.rows.length<=6,text);
    assert.equal(results.hidden,!results.rows.length,text);
    return results.rows.map(row=>row.links.map(a=>a.href));
  };
}

const search = createSearch();
const requests = {
  'mean':'case-part-2', 'average':'case-part-2', 'mean vs median':'case-median',
  'standard deviation':'case-sd-cv','SD':'case-sd-cv','σ':'case-sd-cv','x̄':'case-part-2',
  'conditional probability':'prob-step-3', 'Bayes':'prob-step-5',
  'random variable':'rv-step-1','PMF':'rv-step-2', 'percentiles':'rv-quantiles',
  'population vs sample':'sampling-step-1', 'SE':'sampling-step-3',
  'standard error vs standard deviation':'sampling-step-3','CLT':'sampling-step-5',
  'confidence interval':'estimation-step-6','CI':'estimation-step-6',
  'how much data do I need?':'estimation-step-9', 'margin of error':'estimation-step-5',
  'H₀':'hypothesis-step-1','p value example':'hypothesis-step-3',
  'type II error':'hypothesis-step-2','paired t test':'hypothesis-step-9',
  'ANOVA':'anova-step-1','interaction':'anova-step-12',
  'regression forecast':'regression-step-10','R²':'regression-step-10',
  'r-squared':'regression-step-10','prediction interval':'regression-step-13',
  'formula for the mean':'eq-mean','regression equation':'eq-line',
  'how do I choose a test?':'choose', 'flight':'flight-case',
  'data type':'case-part-1', 'box and whisker plot':'case-part-4',
  'what is the difference between mean and median':'case-median', 'sample or population':'sampling-step-1',
  '90th percentile':'rv-quantiles', 'x̄ and μ':'sampling-step-2',
  'why divide by n−1?':'estimation-step-3', 'difference between standard deviation and standard error':'sampling-step-3',
  'statistical power':'hypothesis-power', 'significance level':'hypothesis-step-2',
  'p < .05':'hypothesis-step-3', 'p=0.03':'hypothesis-step-3',
  'p ≤ α':'hypothesis-step-3', 't vs z':'hypothesis-student',
  'when do I use z instead of t?':'hypothesis-student', 'critical region':'hypothesis-statistic',
  'test for a proportion':'hypothesis-step-6', 'A/B test':'hypothesis-step-10',
  'scatter diagram':'regression-step-1', 'linear regression assumptions':'regression-step-6',
  'prediction vs confidence interval':'regression-step-13', 'how do I choose a statistical test?':'choose',
  'how to study':'study-loop', 'help':'study-loop',
  'warm up':'readiness', 'class 2 introduction':'prob-step-1',
  'mode':'case-mode', 'population variance':'case-part-3',
  'variance vs SD':'case-sd-cv', 'P(A|B)':'prob-step-3',
  'standard normal table':'rv-step-7', 'p̂':'sampling-step-7',
  'nonresponse bias':'sampling-step-9',
  'equal variances':'hypothesis-pooled', 'A/B testing':'hypothesis-step-10',
  'two-tailed p value':'hypothesis-step-3', 'p value vs significance level':'hypothesis-step-3',
  'false positive vs false negative':'hypothesis-step-2', 'ANOVA assumptions':'anova-step-13',
  'CI vs PI':'regression-step-13', 'simple linear regression':'regression-step-4',
  'z score formula':'eq-standard-mean', 'R2 vs correlation':'eq-r-squared',
  'help me choose a test':'choose', 'statistical inference':'inference',
  'typical amount':'case-median', 'reading a histogram':'case-tables',
  'what is the mean?':'case-part-2','false positives':'prob-step-5',
  'class 6 false positives':'hypothesis-step-2','false negatives':'hypothesis-step-2',
  'types of errors':'hypothesis-step-2', 'margins of error':'estimation-step-5',
  'why 95%?':'estimation-step-6', 'what does p < .05 mean?':'hypothesis-step-3',
  'difference between 2 means':'hypothesis-step-7', 'compare 3 averages':'anova-step-3',
  'difference between 2 proportions':'hypothesis-step-10','test level':'hypothesis-step-2',
  'more than two groups':'anova-step-1','reading a chart':'case-charts',
  'what does F mean?':'anova-step-4','how to read an F table':'anova-step-4',
  'predicted versus actual':'regression-step-7','observed vs fitted':'regression-step-7'
};
for (const [request,part] of Object.entries(requests)) {
  const first=search(request)[0];
  assert.equal(first?.[0].split('#')[1],part,request);
  if (parts.has(part)) assert.equal(allSlides.get(first[1].split('&slide=')[1])?.part,part,request);
}
assert.deepEqual(search('mode').map(row=>row[0]),['descriptive-statistics.html#case-mode'],'Exclude matches for model');
assert(search('confid').length>0,'Allow a partial word with no exact matches');
for (const [term,slide] of Object.entries({
  'how do outliers affect the mean':'c1-largest-order','z-table':'c3-normal-table',
  'percentage points':'hypothesis-relative-change','relative change':'hypothesis-relative-change',
  'forecast error':'regression-score-forecast','out of sample forecast':'regression-score-forecast',
  'why square the differences':'c1-squared-gaps','effect of a big order':'c1-largest-order',
  'mutually exclusive events':'prob-independence--reason', 'disjoint events':'prob-independence--reason',
  'probability of an alert':'prob-two-paths', 'true positive rate':'prob-two-denominators',
  'chance of an issue given an alert':'prob-two-denominators',
  'probability of a real issue given an alert':'prob-two-denominators',
  'z tables':'c3-normal-table','why divide by square root of n':'sampling-four-times',
  'p-value vs power':'hypothesis-p-versus-alpha','power vs significance':'hypothesis-p-versus-alpha',
  'p value and power':'hypothesis-p-versus-alpha', 'power vs p value':'hypothesis-p-versus-alpha',
  'compare 3 groups':'anova-spread-picture','compare three means':'anova-spread-picture',
  'why correlation doesn’t imply causation':'regression-causal-check',
  'correlation vs causation':'regression-causal-check'
})) assert(search(term)[0][1].endsWith('&slide='+slide),term);
for (const [page,{classNumber:n}] of Object.entries(classes)) {
  assert.equal(search('class 0'+n+' practice')[0]?.[0],page+'#revision-'+n);
}
for (const empty of ['','     ','qwertyxxyy','<script>alert(1)</script>']) assert.equal(search(empty).length,0);
console.log('Checked '+Object.keys(requests).length+' study queries, the eight practice destinations, empty results and result limits.');
