'use strict';
const fs = require('node:fs');
const path = require('node:path');
const maps = require('../src/lesson-roadmaps.json');

// Each answer points back to a specific reading step.
const checks = [
  [
    ['case-median','Orders cost $10, $11, $12, $13 and $154. Which value describes the middle order?',['$40','$12','$13'],1,'The third of five sorted values is $12. The large order pulls the mean up to $40.'],
    ['case-tables','Of 80 online orders, 12 were late. There were 200 orders in all. What share of online orders was late?',['15%','6%','40%'],0,'The question restricts the group to 80 online orders. Divide 12 by 80.']
  ],
  [
    ['prob-step-3','A filter flagged 30 of 100 invoices. Six flagged invoices were wrong. Given a flag, what is the chance of an error in these records?',['6%','30%','20%'],2,'Among the 30 flags, 6 are errors. The 6% figure uses all invoices.'],
    ['prob-step-2','Two independent deliveries each have a 90% chance of arriving on time. What is the chance at least one is late?',['19%','20%','1%'],0,'Both are on time with probability 0.9 × 0.9 = 0.81. The remaining 19% includes one or two late deliveries.']
  ],
  [
    ['rv-step-3','A warranty pays $100 with probability 0.08 and $0 otherwise. What is the expected payout per warranty?',['$0','$8','$92'],1,'Weight each payout by its probability. The long-run average is $8 even though no claim pays $8.'],
    ['rv-cdf','The chance of at most two calls is 70%. What is the chance of three or more?',['30%','70%','Cannot tell'],0,'Calls are whole counts. Three or more covers exactly the outcomes left after 0, 1 and 2.']
  ],
  [
    ['sampling-step-3','Independent orders have the same spread as before. If the sample grows from 25 to 100, what happens to the standard error of the mean?',['Falls to a quarter','Stays the same','Halves'],2,'The standard error divides the population spread by the square root of sample size. That divisor grows from 5 to 10.'],
    ['sampling-step-1','A shop surveys only loyalty members to estimate spending by all customers. What can more member responses fix?',['Missing nonmembers','Random error among sampled members','Both problems'],1,'More independent random responses from members can improve precision for members. Nonmembers still have no chance to appear.']
  ],
  [
    ['estimation-step-6','What does 95% confidence describe, assuming the method’s conditions hold?',['Long-run coverage of intervals','Share of purchases inside this interval','Chance the next purchase is inside'],0,'Across repeated samples, about 95% of intervals built this way cover the fixed population target.'],
    ['estimation-step-5','A 95% confidence interval for mean spend runs from $68 to $76. Does the entire interval support a mean above $70?',['Yes, its midpoint is $72','Yes, its upper end is $76','No, it includes values below $70'],2,'The midpoint clears the target, but the interval still includes $68. The evidence leaves room for a shortfall.']
  ],
  [
    ['hypothesis-step-3','A right-tailed test gives a p-value of 0.03. What has probability 3% under the null model?',['The null being true','A statistic at least as large as observed','The next order being late'],1,'The tail area describes possible test results under the null and its assumptions. It assigns no probability to the null itself.'],
    ['hypothesis-step-9','The same 24 staff complete a task before and after training. What should a paired test analyse?',['24 within-person differences','48 independent times','Two unrelated teams'],0,'Each person supplies one change. The two times for that person are linked.']
  ],
  [
    ['anova-step-6','A valid one-way ANOVA rejects equal means for three stores. What can you conclude?',['All pairs differ','The largest store is best','At least one mean differs'],2,'The overall test challenges equality. Identifying particular stores requires follow-up comparisons.'],
    ['anova-step-12','A new layout adds 8 sales on weekends and 2 on weekdays. How much larger is its estimated effect on weekends?',['10 sales','6 sales','4 sales'],1,'Subtract the weekday gain from the weekend gain. This difference of differences estimates the interaction.']
  ],
  [
    ['regression-step-3','For a week with 180 orders, the fitted value is 204. What is the residual?',['−24 orders','24 orders','180 orders'],0,'Observed minus fitted is 180 − 204 = −24. The line overestimates orders.'],
    ['regression-step-13','You need a range for next Monday’s individual sales at a given ad spend. Which interval fits?',['Confidence interval for mean sales','Confidence interval for the slope','Prediction interval for one day'],2,'A single day varies around its mean. A prediction interval includes that extra variation, assuming the model applies to Monday.']
  ]
];

const exercise = `<details class="study-panel" id="flight-case">
<summary>Real data · Would you add more flights?</summary>
<p>A planner says, “Traffic rose from January to July 1949. We can expect the same average monthly increase through December.” Test that forecast before committing aircraft.</p>
<p>Each row is one calendar month. The number is total international airline passengers in thousands, across routes. These are recorded totals, not a survey or a count of available seats.</p>
<table><caption>1949 passenger traffic</caption><thead><tr><th scope="col">Month</th><th scope="col">Thousands</th></tr></thead>
<tbody>${['Jan','Feb','Mar','Apr','May','Jun','Jul'].map((m,i)=>`<tr><th scope="row">${m}</th><td>${[112,118,132,129,121,135,148][i]}</td></tr>`).join('')}</tbody></table>
<ol><li>Find the average monthly change from January to July. Count the gaps between months.</li><li>Forecast December using that change, then using July’s total unchanged. Which forecast would you trust?</li><li>Could you treat these months as independent draws? Name one more piece of evidence needed for a route decision.</li></ol>
<details><summary>Check against December and make a decision</summary>
<p>Across six gaps, traffic grew by 36 thousand, or 6 thousand per month on average. Five more gaps put December at 178 thousand. The flat forecast is 148 thousand.</p>
<p>December recorded <strong>118 thousand</strong>. The rising forecast overshot by 60 thousand and the flat one by 30 thousand. The simpler rule won this month. One comparison cannot establish a reliable winner.</p>
<p>Neighbouring months can share trends and seasonal effects. An interval that assumes independent random months could mislead. Compare forecasts over several years, using only information available at each forecast date.</p>
<p><strong>Decision:</strong> Hold off on extra flights until you have compared December demand with capacity and costs on the proposed route. A global total cannot tell you whether those seats would sell.</p></details>
<p>Source: <a href="https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/AirPassengers.html">Box &amp; Jenkins airline series in R</a> · <a href="https://raw.githubusercontent.com/vincentarelbundock/Rdatasets/master/csv/datasets/AirPassengers.csv">Full CSV</a> (time is the year plus the fraction elapsed, value is thousands, rownames is the row number).</p></details>`;

function build(dist, src) {
  const read = file => fs.readFileSync(path.join(dist,file),'utf8');
  function save(file, html, script='') {
    const page = html.replace('</head>','<link rel="stylesheet" href="study.css"></head>')
      .replace('</body>',script+'</body>');
    fs.writeFileSync(path.join(dist,file),page);
  }
  const index = [];
  const equations = read('equation-guide.html');
  for (const [file,{classNumber:n}] of Object.entries(maps)) {
    const html = read(file);
    const {slides} = JSON.parse(html.split('data-presentation-config>')[1].split('</script>')[0]);
    const topics = new Map();
    for (const s of slides) {
      const id = s.id || s.part+'--'+s.kind;
      if (!topics.has(s.part)) topics.set(s.part,[]);
      topics.get(s.part).push([id,s.title,[s.context,s.line,...(s.points || [])].join(' ')]);
    }
    for (const [part,items] of topics) index.push({n,file,part,items});
    const group = equations.split('id="eq-'+n+'"')[1].split('</section>')[0];
    const names = [...group.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m=>m[1]);
    if (!names.length) throw Error('Missing equations for class '+n);
    const aliases = ['descriptive statistics','probability','random variables','sampling distributions','estimation confidence interval','hypothesis testing p-value','analysis of variance','regression R² R squared'];
    index.push({n,file:'equation-guide.html',part:'eq-'+n,items:[['',names.join(' · '),aliases[n-1]]]});
    const questions = checks[n-1].map(([part,prompt,choices,key,why],i)=>{
      if (!topics.has(part) || !choices[key] || !html.includes('id="'+part+'"')) throw Error('Invalid revision check: '+part);
      return `<fieldset data-answer="${key}"><legend>${i+1}. ${prompt}</legend>
${choices.map((option,j)=>`<label><input type="radio" name="study-${i}" value="${j}"> ${option}</label>`).join('')}
<div role="status"></div><p hidden>${why} <a href="#${part}">Review this step →</a></p></fieldset>`;
    }).join('');
    const pos = html.lastIndexOf('<nav ',html.indexOf('</main>'));
    if (!html.slice(pos,pos+130).includes('step-nav')) throw Error('Missing final navigation: '+file);
    const panel = `<details data-revision="${n}" class="study-panel" hidden><summary>Class ${n} revision · 2 questions</summary>${questions}</details>`;
    save(file,html,panel+'<script src="study.js"></script>');
  }
  index.push({n:6,file:'equation-guide.html',part:'test-direction',items:[['','Choose the test direction','left right two sided tail hypothesis testing']]});
  index.push({n:0,file:'course-review.html',part:'flight-case',items:[['','Would you add more flights?','real data airport airline passenger forecast exercise']]});
  const search = `<div class="study-search" id="course-search" hidden><label for="study-query">Search the course</label>
<input type="search" id="study-query" placeholder="Try confidence interval" autocomplete="off">
<div role="status"></div><ul hidden></ul></div>`;
  for (const file of ['index.html','course-introduction.html']) {
    const html = read(file);
    const marker = '<div class="course-stops">';
    if (!html.includes(marker)) throw Error('Missing course route');
    save(file,html.replace(marker,search+marker),`<script type="application/json" id="study-index">${JSON.stringify(index).replace(/</g,'\\u003c')}</script><script src="study.js"></script>`);
  }
  save('course-review.html',read('course-review.html').replace('</main>',exercise+'</main>'),'<script src="study.js"></script>');
  for (const asset of ['study.css','study.js']) fs.copyFileSync(path.join(src,asset),path.join(dist,asset));
}
module.exports = {build};
