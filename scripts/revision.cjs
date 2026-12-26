'use strict';
const fs = require('node:fs');
const path = require('node:path');
const maps = require('../src/lesson-roadmaps.json');
const {math} = require('./course-review.cjs');

const checks = require('../src/revision-checks.json');
const guide = require('../src/equation-guide.json');
const firstReading = require('../src/first-reading.json');
// Verbal questions and common abbreviations should land on the same reading
// step. Keep them on the first teaching slide, away from the bookends.
const termsByPart = {
  'case-part-1':'start begin first class descriptive statistics observations rows missing missingness duplicates data cleaning',
  'case-tables':'contingency table frequency percentage relative frequency',
  'case-part-2':'arithmetic mean average x bar',
  'case-median':'mean vs median outlier middle typical skewed prices',
  'case-part-4':'quartiles interquartile range box plot iqr outlier',
  'case-part-3':'variance squared deviation spread',
  'case-sd-cv':'standard deviation coefficient of variation relative spread z score',
  'case-part-5':'pearson correlation association causation',
  'prob-step-2':'combining events probability union or intersection and complement',
  'prob-step-3':'conditional probability given denominator',
  'prob-step-5':'bayes theorem probability tree false positive base rate reverse conditional probability',
  'prob-step-6':'conditional independence duplicate evidence',
  'rv-step-1':'random variable outcome support',
  'rv-step-2':'probability mass function distribution pmf',
  'rv-cdf':'cumulative distribution function cdf at most percentile rank',
  'rv-step-3':'expected value mean expectation weighted average',
  'rv-step-5':'binomial hypergeometric distribution without replacement',
  'rv-arrivals':'poisson distribution arrivals count',
  'rv-step-6':'probability density function pdf continuous uniform distribution',
  'rv-waits':'exponential distribution waiting time',
  'rv-step-7':'normal distribution bell curve z score',
  'rv-quantiles':'normal quantile percentile inverse cutoff',
  'sampling-step-2':'population sample sampling distribution of the mean x bar mu',
  'sampling-step-3':'standard deviation vs standard error of the mean sem variance of sample mean',
  'sampling-step-4':'law of large numbers lln',
  'sampling-step-5':'central limit theorem clt',
  'sampling-step-7':'sample proportion p hat proportion count buyers',
  'sampling-count-event':'continuity correction normal approximation binomial',
  'sampling-student':'student t distribution t table degrees of freedom',
  'sampling-step-9':'independence cluster selection bias sampling design',
  'estimation-step-1':'estimation parameter estimator estimate',
  'estimation-step-2':'bias unbiased estimator',
  'estimation-step-5':'confidence interval margin of error known standard deviation',
  'estimation-step-6':'confidence interval meaning interpretation 95 percent coverage repeated samples',
  'estimation-step-8':'proportion confidence interval wald wilson',
  'estimation-step-9':'plan sample size mean margin of error',
  'estimation-rate-plan':'plan sample size proportion margin of error',
  'hypothesis-step-1':'hypothesis testing null hypothesis alternative hypothesis tails direction',
  'hypothesis-step-2':'type 1 error false alarm false positive type 2 error miss false negative alpha beta',
  'hypothesis-power':'power sample size type 2 error',
  'hypothesis-step-3':'p-value meaning probability significance null hypothesis testing',
  'hypothesis-step-5':'one sided two sided test confidence interval significance',
  'hypothesis-student':'one sample t test student t test',
  'hypothesis-pooled':'pooled variance equal variances shared standard deviation',
  'hypothesis-step-8':'welch t test two sample independent groups unequal variance',
  'hypothesis-step-9':'paired sample t test matched pairs before after',
  'hypothesis-step-10':'two proportions test conversion rate ab test',
  'anova-step-1':'one way anova analysis of variance',
  'anova-step-4':'f statistic f test ratio between within variance',
  'anova-comparisons':'multiple comparisons post hoc bonferroni',
  'anova-step-12':'two way anova interaction difference in differences',
  'regression-step-1':'regression scatterplot scatter plot predictor response correlation',
  'regression-step-4':'linear regression least squares ols slope intercept',
  'regression-step-7':'residual plot diagnosis',
  'regression-step-10':'forecast validation out of sample r squared r2 baseline held out',
  'regression-step-12':'confidence interval average response',
  'regression-step-13':'prediction interval individual forecast',
  'regression-step-14':'causation extrapolation outlier leverage confounding'
};

// A beginner searching "mean" needs its first definition, even when a later
// lesson also has the word in its title. The first phrase doubles as a clear
// link label. The other phrases identify equivalent requests.
const startHere = {
  'case-part-1': 'Reading a data set|descriptive statistics|data|missing data|data type|types of data|cleaning data|data cleaning|categorical data|numerical data|type of variable',
  'case-tables': 'Frequency and percentage tables|frequency|percentage|frequency table|percent|percentages|histogram|reading a histogram|frequency polygon',
  'case-charts': 'Choosing a graph|charts|bar chart|reading a chart|reading a graph',
  'case-part-2': 'Arithmetic mean|mean|average|x bar',
  'case-median': 'Median and the effect of outliers|median|mean vs median|median vs mean|median or mean|mean or median|outlier|typical amount|typical order',
  'case-mode': 'Mode|most common',
  'case-part-4': 'Quartiles and boxplots|quartile|quartiles|iqr|interquartile range|box plot|box and whisker plot|boxplot|Q1|Q3',
  'case-part-3': 'Variance|sample variance|population variance|spread',
  'case-sd-cv': 'Standard deviation|sigma|sample standard deviation|coefficient of variation|cv|standard deviation vs variance|variance vs standard deviation|variance and standard deviation',
  'case-covariance':'Covariance',
  'case-part-5': 'Correlation|correlation coefficient|pearson correlation',
  'prob-step-1': 'Probability, events and outcomes|probability|event|sample space',
  'prob-step-2': 'Adding probabilities|and|or|union|intersection|overlap|complement',
  'prob-step-3': 'Conditional probability|given',
  'prob-step-7': 'Permutations and combinations|permutation|combination',
  'prob-independence': 'Independence|independent events',
  'prob-step-5': 'Bayes’ theorem|bayes|base rate|false positive|reverse conditional probability',
  'prob-odds':'Odds|likelihood ratio',
  'rv-step-1': 'Random variables|random variable',
  'rv-step-2': 'Probability distributions|distribution|probability distribution|pmf',
  'rv-step-3': 'Expected value|expectation|expected payout',
  'rv-step-5': 'Binomial and hypergeometric models|binomial|binomial distribution|hypergeometric',
  'rv-step-7': 'Normal distribution|normal|normal curve|z score|standard normal',
  'rv-quantiles': 'Percentiles and cutoffs|percentile|quantile|normal quantile',
  'sampling-step-1':'Population and sample|population|sample|sample vs population|population vs sample|sample or population|population or sample',
  'sampling-step-2':'Sampling distribution|sample mean|sampling distribution of the mean|x bar vs mu|x bar and mu',
  'sampling-step-3':'Standard error|standard error of the mean|standard error vs standard deviation|standard deviation vs standard error',
  'sampling-step-5':'Central limit theorem|clt',
  'sampling-step-7':'Sample proportions|sample proportion|p hat',
  'sampling-step-9':'Sampling design|nonresponse bias|non response bias|selection bias|cluster sampling',
  'sampling-student':'Student’s t distribution|t distribution|degrees of freedom',
  'estimation-step-1':'Estimation|parameter|estimator|estimate',
  'estimation-step-3':'Why sample variance uses n − 1|why n-1|why divide by n-1|n minus one',
  'estimation-step-5':'Building a confidence interval|margin of error|confidence level',
  'estimation-step-6':'What a confidence interval means|confidence interval|95 percent confidence interval|coverage|interpret a confidence interval|why 95 percent',
  'estimation-step-8':'Confidence interval for a proportion|proportion confidence interval|rate interval',
  'estimation-step-9':'Choosing a sample size|sample size',
  'hypothesis-step-1':'Hypothesis testing|hypothesis|hypothesis test|null hypothesis|alternative hypothesis|test hypothesis',
  'hypothesis-step-2':'Type I and Type II errors|type 1 error|type 2 error|types of errors|alpha|beta|significance level|test level|false negative|false positive vs false negative|false negative vs false positive',
  'hypothesis-step-3':'Interpreting a p-value|p-value|significance|statistical significance|reject null hypothesis|p vs alpha|p value vs alpha|p value vs significance level|significance level vs p value|alpha vs p value|one sided p value|two sided p value',
  'hypothesis-student':'One-sample t test|t test|z vs t|t vs z|t or z|z or t|z test vs t test|t test vs z test',
  'hypothesis-power':'Power and sample size|statistical power|power of a test|power|test power|power calculation',
  'hypothesis-statistic':'Critical values and cutoffs|critical value|critical region|rejection region|test statistic',
  'hypothesis-pooled':'Equal variances and pooling|equal variance|pooled variance|pooled t test',
  'hypothesis-step-4':'One-sample z test|z test|test of a mean with known standard deviation',
  'hypothesis-step-6':'Testing one proportion|test for a proportion|one proportion z test|one sample proportion test',
  'hypothesis-step-8':'Welch’s two-sample t test|Welch t test|independent samples t test|two sample t test',
  'hypothesis-step-10':'Comparing two proportions|ab test|two proportion z test|two sample proportion test|ab testing|difference between two proportions|compare two rates|compare two percentages',
  'hypothesis-step-7':'Paired or independent samples|paired vs independent|comparing two means|compare two means|difference between two means|two averages',
  'hypothesis-step-9':'Paired t test|paired test|matched pairs',
  'anova-step-1':'Comparing means with ANOVA|anova|one way anova|analysis of variance|more than two groups|more than two means|compare several groups',
  'anova-step-4':'The F statistic|f|f statistic|f test|f ratio|f table|read an f table',
  'anova-step-12':'Two-way ANOVA and interaction|interaction|two way anova',
  'anova-step-13':'Checking ANOVA assumptions|anova assumptions|randomization|independent replications',
  'regression-step-1':'Regression and scatterplots|regression|scatterplot|scatter plot|scatter diagram|scattergraph|linear trend',
  'regression-step-2':'Slope and intercept|slope|intercept',
  'regression-step-4':'Fitting a regression line|linear regression|regression line|simple linear regression|least squares|regression coefficient',
  'regression-step-6':'Regression assumptions|linear regression assumptions|normality of regression errors|normality',
  'regression-step-7':'Residuals|residual|residual plot|predicted vs actual|actual vs predicted|observed vs fitted|fitted vs observed',
  'regression-step-10':'R² and checking a forecast|r2|regression forecast',
  'regression-step-13':'Prediction interval|prediction|one new week|prediction vs confidence interval|confidence vs prediction interval|confidence interval vs prediction interval|prediction interval vs confidence interval|ci vs pi|pi vs ci',
  'regression-step-14':'Causation and extrapolation|extrapolation|causation'
};

// For a worked example inside a longer step, send the secondary slide
// link to the calculation itself. The main link keeps the full explanation.
const examplesById = {
  'c1-largest-order':'How outliers affect the mean|mean affected by outliers|outlier effect on mean|effect of a large order|effect of a big order',
  'c1-squared-gaps':'Why square the differences?|why square deviations|why square the gaps|squared differences from the mean',
  'prob-independence--reason':'Mutually exclusive and independent events|mutually exclusive events|disjoint events|mutually exclusive vs independent|independent vs mutually exclusive',
  'prob-two-paths':'The two paths to an alert|probability of an alert|total probability|probability tree',
  'prob-two-denominators':'Which orders count in each alert rate?|given an alert|chance of an issue given an alert|probability of a real issue given an alert|true positive rate|false positive rate',
  'c3-normal-table':'Reading a normal table|standard normal table|normal table|z table|read normal table|read z table',
  'sampling-four-times':'Why divide by the square root of n?|square root of sample size|standard error and sample size',
  'hypothesis-p-versus-alpha':'How p-values, significance levels and power differ|p value vs power|power vs p value|power vs significance|power vs alpha|p value and power',
  'hypothesis-relative-change':'Percentage points and relative change|percentage point|percent vs percentage point|percentage vs percentage point|percentage point vs percent|percent change vs percentage point|relative lift|relative change|relative increase|absolute vs relative change',
  'anova-spread-picture':'Comparing three group means|compare three groups|compare three averages|compare three means|difference between three averages|within vs between groups',
  'regression-causal-check':'Why correlation does not imply causation|correlation vs causation|correlation and causation|association vs causation|does correlation prove causation',
  'regression-score-forecast':'Checking a forecast|forecast|forecast error|prediction error|out of sample forecast|check forecast|validate forecast|forecast baseline'
};

const escape = value => value.replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

// Place the checks in the last reading step, so direct links, Back and
// a script-free reading path all use the same document structure.
function revisionPanel(n, steps) {
  const items = checks[n-1].map(({part, prompt, options, answer}, i) => {
    const step = steps.find(s => s.id === part);
    if (!step || !prompt || !options[answer] || options.length !== 3) {
      throw Error('Invalid revision check for class ' + n + ', question ' + (i+1));
    }
    const choices = options.map(([option, hint], j) => {
      if (!option || !hint) throw Error('Missing answer or feedback in ' + part);
      const result = j === answer ? 'Correct.' : 'Try again.';
      return `<label><input type="radio" name="study-${n}-${i}" value="${j}"><span>${escape(option)}</span><span class="study-reason"><strong>${result}</strong> ${escape(hint)}</span></label>`;
    });
    return `<fieldset data-check-key="${answer}"><legend>${i+1}. ${escape(prompt)}</legend>
${choices.join('\n')}
<div role="status" aria-atomic="true"></div><p class="study-return"><a href="#${part}">Review · ${escape(step.short)} →</a></p></fieldset>`;
  });
  return `<details data-revision="${n}" class="study-panel" id="revision-${n}"><summary>Class ${n} revision · ${items.length} questions</summary><p>Choose an answer for a clue or explanation. You can try again.</p>${items.join('')}</details>`;
}

const exercise = `<details class="study-panel" id="flight-case">
<summary>Real data · Would you add more flights?</summary>
<p>A planner says, “Traffic rose from January to July 1949. We can expect the same average monthly increase through December.” Test that forecast before committing aircraft.</p>
<p>Each row is one calendar month. The totals count international airline passengers in thousands across routes. For example, 112 means 112,000 passengers. We have no seat counts.</p>
<table><caption>1949 passenger traffic</caption><thead><tr><th scope="col">Month</th><th scope="col">Thousands</th></tr></thead>
<tbody>${['Jan','Feb','Mar','Apr','May','Jun','Jul'].map((m,i)=>`<tr><th scope="row">${m}</th><td>${[112,118,132,129,121,135,148][i]}</td></tr>`).join('')}</tbody></table>
<ol><li>Find the average monthly change from January to July. Count the gaps between months.</li><li>Forecast December using that change, then using July’s total unchanged. Which forecast would you trust?</li><li>Could you treat these months as independent draws? Name one more piece of evidence needed for a route decision.</li></ol>
<details><summary>Check against December and make a decision</summary>
<p>Seven months give six changes. The first runs from January to February. In thousands of passengers, the average change per month is</p>
<p class="review-calc">${math(String.raw`\frac{148-112}{6}=6`)}</p>
<p>From July to December there are five more changes. Extend that pace to get ${math(String.raw`148+5(6)=178`)}. The flat rule keeps July’s 148.</p>
<p>December recorded <strong>118 thousand</strong>. Subtract each forecast from 118. A negative error means the forecast was too high.</p>
<table><caption>December check, in thousands</caption><thead><tr><th scope="col">Rule</th><th scope="col">Forecast</th><th scope="col">Error</th></tr></thead>
<tbody><tr><th scope="row">Trend</th><td>178</td><td>−60</td></tr><tr><th scope="row">Flat</th><td>148</td><td>−30</td></tr></tbody></table>
<p>The flat rule missed by half as much this month. <a href="regression.html#regression-step-10">Test both rules on more months</a>, using only information available at each forecast date.</p>
<p>Nearby months can share trends and seasonal patterns. Treating them as independent draws could give a misleading interval.</p>
<p><strong>Decision.</strong> Hold off on extra flights. Compare December demand with capacity and costs on the proposed route. A global total cannot tell us whether those seats would sell.</p></details>
<p>Data from the <a href="https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/AirPassengers.html">Box &amp; Jenkins airline series in R</a> · <a href="https://raw.githubusercontent.com/vincentarelbundock/Rdatasets/master/csv/datasets/AirPassengers.csv">Full CSV</a> (time is the year plus the fraction elapsed, value is thousands, rownames is the row number).</p></details>`;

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
      const row = [id,s.title,[s.context,s.line,...(s.points || [])].join(' ')];
      if (examplesById[id]) row.push('','',examplesById[id]);
      topics.get(s.part).push(row);
    }
    for (const {id:part,short} of maps[file].steps) {
      const items = topics.get(part);
      const intro = slides.find(s => s.part === part && !s.phase);
      const lead = items?.find(row => intro && row[0] === (intro.id || part+'--'+intro.kind)) || items?.[0];
      if (!lead) throw Error('Missing search target ' + part);
      lead[2] += ' ' + (firstReading[part]?.lead || '');
      lead.push('', [short,termsByPart[part]].filter(Boolean).join(' '));
      index.push({n,file,part,items,start:startHere[part]});
    }
    const group = guide[n-1];
    index.push({n,file,part:'revision-'+n,items:[['','Revision check · '+group.name,'practice quiz self check questions revision', '', 'revision check practice quiz']]});
    if (group.href !== file) throw Error('Wrong class for equation guide: '+file);
    const formulas = group.items.map(({id,title,step,terms})=>{
      if (!topics.has(step) || !equations.includes('id="eq-'+id+'"')) throw Error('Missing equation: '+id);
      return ['',title,terms,'eq-'+id];
    });
    index.push({n,file:'equation-guide.html',part:'eq-'+n,items:formulas});
    for (const {part} of checks[n-1]) {
      if (!topics.has(part) || !html.includes('id="'+part+'"')) throw Error('Invalid revision link: '+part);
    }
    const pos = html.lastIndexOf('<nav ',html.indexOf('</main>'));
    if (!html.slice(pos,pos+130).includes('step-nav')) throw Error('Missing final navigation: '+file);
    const panel = revisionPanel(n, maps[file].steps);
    save(file,html.slice(0,pos)+panel+html.slice(pos),'<script src="study.js"></script>');
  }
  index.push({n:6,file:'equation-guide.html',part:'test-direction',items:[['','Choose the test direction','left right two sided tail hypothesis testing']]});
  index.push({n:0,file:'index.html',part:'study-loop',start:'How to study|help|study tips|study routine|what comes first|where to start|how to learn|learn',items:[['','How to study','guidance for beginners','','study']]});
  index.push({n:0,file:'index.html',part:'readiness',start:'Four warm-ups|warm up|warmup|fractions|readiness',items:[['','Four warm-ups','practice before class','','warm up']]});
  index.push({n:0,file:'course-review.html',part:'route',items:[['','Follow the eight classes','full course summary overview map route synthesis revision review']]});
  index.push({n:0,file:'course-review.html',part:'choose',start:'Choosing a method|choose test|which test|choose method|test selection|choose statistical test|statistical test|pick a method|select test',items:[['','Choose a method','course synthesis method guide which test choose comparison','', 'choose test method']]});
  index.push({n:0,file:'course-review.html',part:'inference',start:'From a sample to a claim|inference|statistical inference',items:[['','Statistical inference','inference estimation test results sample evidence','','inference']]});
  index.push({n:0,file:'course-review.html',part:'worked',items:[['','What share arrives late?','course synthesis confidence interval rate worked example delivery decision']]});
  index.push({n:0,file:'course-review.html',part:'threshold',items:[['','How unusual is 25% if the rate is 20%?','course synthesis test late rate above 20% one-sided hypothesis p-value benchmark worked example']]});
  index.push({n:0,file:'course-review.html',part:'brief',items:[['','Write the decision brief','course synthesis summary conclusion business recommendation']]});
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
module.exports = {build, revisionPanel};
