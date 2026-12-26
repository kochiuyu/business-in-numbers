'use strict';
const fs = require('node:fs');
const path = require('node:path');
const katex = require('katex');
const navigation = require('./navigation.cjs');
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math = tex => `<span class="review-math">${katex.renderToString(tex,{output:'htmlAndMathml',throwOnError:true,strict:'error',trust:false})}</span>`;
const classes = [
  ['descriptive-statistics.html','Records','What is a typical order worth?'],
  ['probability.html','Alerts','How often is an alert right?'],
  ['random-variables.html','Demand','How many orders might arrive?'],
  ['sampling-distributions.html','Samples','Why do sample means differ?'],
  ['estimation.html','Intervals','Could the mean be below $70?'],
  ['hypothesis-testing.html','Testing','Is the mean above 24 hours?'],
  ['anova.html','ANOVA','Do packing times vary by process?'],
  ['regression.html','Regression','Can ad spend predict orders?']
];
const card = (number, title, question, href) => `<a class="review-route-card" href="${href}"><span>${number}</span><strong>${title}</strong><small>${question}</small></a>`;
const scene = (id, eyebrow, title, body) => `<section class="review-scene" id="${id}" data-review-slide aria-labelledby="${id}-title"><div class="review-scene-head"><span class="eyebrow">${eyebrow}</span><h2 id="${id}-title">${title}</h2></div>${body}</section>`;
function shell(title, description, body, scripts='') {
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(description)}"><title>${esc(title)} · Business in Numbers</title><link rel="stylesheet" href="vendor/katex/katex.min.css"><link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="course-review.css"></head><body class="course-review"><a class="skip" href="#main">Skip to content</a><header class="top"></header><main id="main">${body}</main><footer><span class="brand-footer">BUSINESS IN NUMBERS</span><span>Eight classes · Business statistics</span><a href="index.html">Course home</a></footer>${scripts}</body></html>`;
  return navigation.enhance(html,title.startsWith('Course synthesis')?'course-review.html':'equation-guide.html');
}

function synthesis() {
  const route=classes.map((c,i)=>card(String(i+1).padStart(2,'0'),c[1],c[2],c[0])).join('');
  const slides=[
    scene('route','01 / THE WHOLE COURSE','Eight questions, one course',
      `<div class="review-route">${route}</div>
       <p class="review-keyline">Choose a question to revisit its class.</p>`),
    scene('choose','02 / CHOOSE A METHOD','Start with the question',
      `<div class="review-choices">
        <div><b>What happened?</b><p>Describe the <a href="descriptive-statistics.html#case-part-1">records</a>. Compare the middle, the spread and any unusual values.</p></div>
        <div><b>What might happen?</b><p>Find the <a href="probability.html#prob-step-3">chance of an event</a> or model the <a href="random-variables.html#rv-step-2">range of outcomes</a>.</p></div>
        <div><b>What can a sample tell us?</b><p>Check <a href="sampling-distributions.html#sampling-step-1">who was sampled</a>. Then <a href="estimation.html#estimation-step-5">estimate a range</a> or <a href="hypothesis-testing.html#hypothesis-step-1">test a claim</a>.</p></div>
        <div><b>Which comparisons matter?</b><p>Compare <a href="anova.html#anova-step-1">group means with ANOVA</a> or <a href="regression.html#regression-step-2">fit a line</a> to predict from a numeric input.</p></div>
       </div><p class="review-keyline">Decide what one row represents before picking a calculation.</p>`),
    scene('inference','03 / FROM SAMPLE TO CLAIM','Could more data fix the problem?',
      `<div class="review-columns">
        <article><h3>Sampling variation</h3><p>A random sample of 100 deliveries can give a different late rate from the next 100.</p><p>With the same design, 400 independent deliveries halve the standard error. The rate becomes more precise.</p></article>
        <article><h3>Design and model limits</h3><p>If the file covers only weekday deliveries, it tells us little about weekend delays.</p><p>Even 4,000 weekday deliveries leave that gap. Include weekends or narrow the claim.</p></article>
       </div><p class="review-keyline">First check who is missing. Then ask how much the estimate could vary.</p>`),
    scene('worked','04 / ESTIMATE A RATE','What share arrives late?',
      `<div class="review-columns">
        <article><h3>Count the late orders</h3><p>A retailer plans a one-sided test at 5% for a late rate above 20%. A random sample finds 25 late deliveries in 100.</p>
         <p class="review-calc">${math(String.raw`\hat p=25/100=0.25`)}${math(String.raw`\widehat{\mathrm{SE}}=\sqrt{\frac{0.25(0.75)}{100}}\approx0.0433`)}</p>
         <p>The estimated standard error is 4.33 percentage points.</p></article>
        <article><h3>Allow for uncertainty</h3><p>Assume independent deliveries with a common late rate. An approximate two-sided 95% interval is</p>
         <p class="review-calc">${math(String.raw`0.25\pm1.96(0.0433)`)}${math(String.raw`\approx[16.5\%,\ 33.5\%]`)}</p>
         <p>Rates on either side of 20% fit.</p></article>
       </div><p class="review-keyline">Next, test for a rate above 20%.</p>`),
    scene('threshold','05 / TEST THE THRESHOLD','How unusual is 25% if the rate is 20%?',
      `<div class="review-columns">
        <article><h3>Start at the limit</h3><p>Expect 20 late and 80 on time per 100. The counts support a normal approximation.</p>
         <p class="review-calc">${math(String.raw`\mathrm{SE}_0=\sqrt{\frac{0.20(0.80)}{100}}=0.04`)}</p>
         <p>The <a href="hypothesis-testing.html#hypothesis-step-6">test</a> uses 20% for its standard error. The interval used 25%.</p></article>
        <article><h3>Look above the limit</h3><p>The five-point gap is 1.25 standard errors above the limit.</p>
         <p class="review-calc">${math(String.raw`z=\frac{0.25-0.20}{0.04}=1.25`)}${math(String.raw`p\approx P(Z\ge1.25)\approx0.106`)}</p>
         <p>“Above” means we count the upper tail of the standard normal curve.</p></article>
       </div><p class="review-keyline">The p-value of about 10.6% exceeds 5%. A breach remains possible but unproven.</p>`),
    scene('compare','06 / MATCH THE CLAIM','Which claim can we defend?',
      `<div class="review-columns three">
        <article><h3>Description</h3><p>“In this sample, 25 of 100 deliveries were late.”</p><p>Check promised times and duplicate orders.</p></article>
        <article><h3>Prediction</h3><p>“Around 25 of the next 100 may be late.”</p><p>This assumes similar conditions. Test it on later orders.</p></article>
        <article><h3>Causation</h3><p>“The new dispatch process caused the delays.”</p><p>We need a fair comparison with the old process. A single rate cannot establish a cause.</p></article>
       </div><p class="review-keyline">Only the first claim follows from the count.</p>`),
    scene('brief','07 / THE FINAL BRIEF','What should the manager do?',
      `<ol class="review-brief">
        <li><b>Decision</b> Should we act on a possible breach of the 20% limit?</li>
        <li><b>Evidence</b> In a random sample, 25 of 100 deliveries were late.</li>
        <li><b>Method</b> We assumed independent deliveries with a common late rate and tested for a breach at 5%.</li>
        <li><b>Result</b> We estimate 25% late. The 95% interval runs from about 16.5% to 33.5%. The test is inconclusive.</li>
        <li><b>Recommendation</b> Audit delays now. Check route and weekend coverage. Sample more orders before changing the whole process.</li>
       </ol>`),
    scene('next','08 / REVISIT','Try the reasoning on a new case',
      `<div class="review-columns">
        <article><h3>Make a forecast</h3><p>Would you add more flights after a busy July? Use <a href="#flight-case">historical passenger counts</a> to make two predictions before revealing December.</p></article>
        <article><h3>Find the missing step</h3><p>Use the <a href="#choose">question guide</a> to choose a method. The <a href="equation-guide.html">equation guide</a> links every formula to its worked lesson.</p></article>
       </div><p class="review-keyline">Finish in plain words. What would you do, how certain are you, and what could change your mind?</p>`)
  ];
  const body=`<div class="review-hero"><span class="eyebrow">COURSE SYNTHESIS</span><h1>Put the eight classes together.</h1><p>Choose a method and follow one delivery decision from the first count to a recommendation.</p><div class="review-actions"><a href="equation-guide.html">Open equation guide →</a><button type="button" id="review-present">Present synthesis</button><button type="button" onclick="window.print()">Print synthesis</button></div></div>
   <nav class="review-local" aria-label="Course synthesis sections">${slides.map((s,i)=>`<a href="#${s.match(/id="([^"]+)"/)[1]}">${i+1}. ${['Route','Choose','Inference','Estimate','Test','Claims','Brief','Revisit'][i]}</a>`).join('')}</nav>
   <div class="review-deck">${slides.join('')}</div>
   <nav class="review-controls" aria-label="Presentation controls" hidden><button type="button" id="review-prev">Previous</button><span id="review-count" aria-live="polite"></span><button type="button" id="review-next">Next</button><button type="button" id="review-exit">Exit slides</button></nav>`;
  return shell('Course synthesis','Review the eight-class business statistics course, choose a method and make an evidence-based recommendation.',body,'<script src="course-review.js"></script>');
}
// The printed reference and course search share one set of topics and links.
const groups=require('../src/equation-guide.json');
// These equations occupy their own rows. Keep both halves of a fraction
// at reading size, while inline symbols elsewhere in the guide stay compact.
const equationRow = tex => math('\\displaystyle ' + tex);
function equationCard(item,href) {
  const {id,title,step,tex,worked,meaning,condition}=item;
  const lesson=`${href}#${step}`;
  return `<article class="equation-card" id="eq-${id}">
    <h3><a href="${lesson}" aria-label="${esc(title)} · open the worked lesson">${esc(title)}</a></h3>
    <div class="equation-formula">${tex.map(equationRow).join('')}</div>
    <p>${esc(meaning)}</p>
    <div class="equation-example"><span class="sr-only">Example</span>${equationRow(worked)}</div>
    <p class="equation-condition">${esc(condition)}</p>
  </article>`;
}
function equations() {
  const cards=groups.map(({name,href,items},i)=>`<section class="equation-group" id="eq-${i+1}" aria-labelledby="eq-${i+1}-title">
    <div class="equation-group-head"><span class="eyebrow">CLASS ${i+1}</span><h2 id="eq-${i+1}-title">${esc(name)}</h2></div>
    <div class="equation-grid">${items.map(item=>equationCard(item,href)).join('')}</div>
  </section>`).join('');
  const body=`<div class="review-hero"><span class="eyebrow">QUICK REFERENCE</span><h1>Equations with a purpose.</h1>
    <p>Choose a topic. Each formula title opens its worked lesson.</p>
    <div class="review-actions"><a href="course-review.html">Course synthesis →</a><button type="button" onclick="window.print()">Print equation guide</button></div>
  </div>
  <nav class="equation-toc" aria-label="Equation topics">${groups.map((g,i)=>`<a href="#eq-${i+1}">${i+1}. ${esc(g.name)}</a>`).join('')}<a href="#test-direction">Test direction</a></nav>
  <aside class="equation-notation"><h2>Read the symbols</h2>
    <p>In a <b>sample</b> of ${math('n')} records, ${math(String.raw`\bar x`)} is the mean, ${math('s')} is the standard deviation and ${math(String.raw`\hat p`)} is a proportion. The corresponding <b>population</b> values are ${math(String.raw`\mu`)}, ${math(String.raw`\sigma`)} and ${math('p')}.</p>
    <p><b>SD</b> describes how individual values vary. <b>SE</b> describes how a statistic varies across samples. ${math(String.raw`\sum`)} means add the indicated terms.</p>
  </aside>
  ${cards}
  <section class="equation-group" id="test-direction"><div class="equation-group-head"><span class="eyebrow">CLASS 6</span><h2>Which results count as extreme?</h2><a href="hypothesis-testing.html#hypothesis-step-5">Match a test and interval →</a></div>
   <p>Choose the direction before seeing the data. For a test of one mean, compare the population mean ${math(String.raw`\mu`)} with a specified benchmark ${math(String.raw`\mu_0`)}. The null model supplies the reference at equality.</p>
   <div class="equation-table-wrap"><table><caption>Same observed score of z = 2, different predeclared questions</caption><thead><tr><th scope="col">Question</th><th scope="col">Alternative</th><th scope="col">Null hypothesis</th><th scope="col">Which tail?</th><th scope="col">Normal p-value</th></tr></thead><tbody>
    <tr><th scope="row">Any change?</th><td>${math(String.raw`H_1:\mu\ne\mu_0`)}</td><td>${math(String.raw`H_0:\mu=\mu_0`)}</td><td>Both tails</td><td>0.0455</td></tr>
    <tr><th scope="row">A decrease?</th><td>${math(String.raw`H_1:\mu<\mu_0`)}</td><td>${math(String.raw`H_0:\mu\ge\mu_0`)}</td><td>Left tail</td><td>0.9772</td></tr>
    <tr><th scope="row">An increase?</th><td>${math(String.raw`H_1:\mu>\mu_0`)}</td><td>${math(String.raw`H_0:\mu\le\mu_0`)}</td><td>Right tail</td><td>0.0228</td></tr>
   </tbody></table></div>
   <p class="equation-caution">A p-value is a tail probability under the null model. It describes results at least as extreme as the one observed. Reject the null when the p-value is at most the chosen significance level ${math(String.raw`\alpha`)}. Nonrejection does not prove the null.</p>
  </section>
  <section class="equation-end"><h2>Finish with a decision</h2><p>What are the units? Whom does the sample cover? Could the uncertainty change your recommendation? <a href="course-review.html#brief">Read a worked briefing →</a></p></section>`;
  return shell('Equation guide','A printable guide to 24 business statistics calculations, with examples, conditions and direct lesson links.',body);
}
function build(dist) {
  fs.copyFileSync(path.join(src,'course-review.css'),path.join(dist,'course-review.css'));
  fs.copyFileSync(path.join(src,'course-review.js'),path.join(dist,'course-review.js'));
  fs.writeFileSync(path.join(dist,'course-review.html'),synthesis());
  fs.writeFileSync(path.join(dist,'equation-guide.html'),equations());
}
module.exports={build,synthesis,equations,groups,math};
