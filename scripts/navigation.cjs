'use strict';
// One navigation definition for the introduction and every lesson.
const classes = [
  ['descriptive-statistics.html', 'Descriptive statistics', 'Describe the data you have'],
  ['probability.html', 'Probability', 'Reason about uncertainty'],
  ['random-variables.html', 'Random variables', 'Model possible outcomes'],
  ['sampling-distributions.html', 'Sampling distributions', 'Understand sample variation'],
  ['estimation.html', 'Estimation', 'Estimate with uncertainty'],
  ['hypothesis-testing.html', 'Hypothesis testing', 'Evaluate a business claim'],
  ['anova.html', 'ANOVA', 'Compare several groups'],
  ['regression.html', 'Regression', 'Explain and predict']
];
const plans = require('../src/lesson-roadmaps.json');
const firstStep = file => `${file}#${plans[file].steps[0].anchor}`;
function sharingMetadata(html,file) {
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description=html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  if(!title||!description)throw Error('Missing page title or description: '+file);
  const url='https://kochiuyu.github.io/business-in-numbers/'+(file==='index.html'||file==='course-introduction.html'?'':file);
  return `<link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary">`;
}
const sections = {
  'index.html': [['start-here-overview', 'Overview'], ['course-route', 'Eight classes'], ['study-loop', 'How to study'], ['readiness', 'Warm-up']],
  'course-introduction.html': [['learning-start', 'Overview'], ['course-route', 'Eight classes'], ['study-loop', 'How to study'], ['readiness', 'Warm-up']],
  'course-review.html': [['route', 'Course route'], ['choose', 'Choose'], ['inference', 'Inference'], ['brief', 'Final brief']],
  'equation-guide.html': [['eq-1', 'Describe'], ['eq-4', 'Sample'], ['eq-6', 'Test'], ['test-direction', 'Test direction']],
  'descriptive-statistics.html': [['learning-start', 'Business case'], ['lessons', 'Fourteen steps'], ['lab', 'Order lab'], ['charts', 'Charts'], ['case-brief', 'Decision brief'], ['practice', 'Practice']],
  'probability.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['bayes-lab', 'Explore'], ['tools', 'Tools'], ['practice', 'Practice']],
  'random-variables.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['count-lab', 'Explore'], ['tools', 'Tools'], ['practice', 'Practice']],
  'sampling-distributions.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['sampling-lab', 'Explore'], ['tools', 'Tools'], ['practice', 'Practice']],
  'estimation.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['quality-lab', 'Explore'], ['tools', 'Tools'], ['practice', 'Practice']],
  'hypothesis-testing.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['tools', 'Tools'], ['knowledge-check', 'Practice']],
  'anova.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['interaction-lab', 'Explore'], ['tools', 'Tools'], ['practice', 'Practice']],
  'regression.html': [['learning-start', 'Overview'], ['lessons', 'Learn'], ['model-lab', 'Explore'], ['tools', 'Tools'], ['practice', 'Practice']]
};
function enhance(html, file) {
  if (!sections[file]) throw Error('Unknown navigation page: '+file);
  if(file==='descriptive-statistics.html')html=html.replace('<title>Descriptive Statistics · Business in Numbers</title>','<title>Class 1 · Descriptive Statistics · Business in Numbers</title>');
  const index = classes.findIndex(c => c[0] === file);
  // Keep Learn at the visible step. Older links into the detailed
  // reference still resolve, but should not skip the worked example.
  if (index >= 4 && !html.includes('id="lessons"')) {
    const heading = '<section class="block c'+(index+1)+'-lessons"';
    if (!html.includes(heading+'>')) throw Error('Missing lesson section in '+file);
    html = html.replace(heading+'>',heading+' id="lessons">');
  }
  const review = file === 'course-review.html' || file === 'equation-guide.html';
  const intro = index < 0 && !review;
  const current = review ? (file === 'course-review.html' ? 'Course synthesis' : 'Equation guide') : intro ? 'Course introduction' : classes[index][1];
  const number = review ? 'Course review' : intro ? 'Start here' : `Class ${index + 1} of 8`;
  const next = review ? null : classes[intro ? 0 : index + 1];
  const header = `<header class="course-header">
  <div class="course-header-main">
    <a class="brand" href="index.html" aria-label="Business in Numbers · course home"${intro ? ' aria-current="page"' : ''}><span class="brandmark" aria-hidden="true">▥</span><span>BUSINESS<br><b>IN NUMBERS</b></span></a>
    <div class="course-header-actions">
      <details class="course-picker">
        <summary aria-controls="course-menu"><span>Browse classes</span><span class="course-picker-count" aria-hidden="true">${intro ? '01–08' : String(index+1).padStart(2,'0')+' / 08'}</span><svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></summary>
        <div class="course-menu" id="course-menu">
          <div class="course-menu-heading"><div><span class="course-menu-eyebrow">THE LEARNING PATH</span><p>From data to decisions.</p></div><a href="index.html"${intro ? ' aria-current="page"' : ''}>Course introduction <span aria-hidden="true">↗</span></a></div>
          <nav aria-label="All classes"><ol>${classes.map(([href,title,description],i)=>`<li><a href="${href}"${index===i?' aria-current="page"':''}><span class="course-menu-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span class="course-menu-copy"><span class="course-menu-title"><span class="sr-only">Class ${i+1}: </span>${title}</span><small>${description}</small></span>${index===i?'<span class="course-menu-current">Current</span>':''}</a></li>`).join('')}</ol></nav>
          <div class="course-menu-footer"><span>Follow in order, or revisit any class.</span>${next?`<a href="${firstStep(next[0])}">${intro?'Begin Class 1':'Next: Class '+(index+2)} <span aria-hidden="true">→</span></a>`:'<a href="index.html">Back to course overview <span aria-hidden="true">→</span></a>'}</div>
        </div>
      </details>
    </div>
  </div>
  <div class="course-header-context">
    <div class="course-location"><span>${number}</span><b>${current}</b></div>
    <nav class="lesson-shortcuts" aria-label="On this page">${sections[file].map(([id,label])=>`<a href="#${id}">${label}</a>`).join('')}</nav>
  </div>
</header>`;
  if (!/<header class="top">[\s\S]*?<\/header>/.test(html)) throw Error('Missing course header: '+file);
  const reviewHeader = header.replace('Follow in order, or revisit any class.</span>', 'Follow in order, or revisit any class. <a href="course-review.html">Course synthesis</a> · <a href="equation-guide.html">Equation guide</a></span>').replace('00 / 08', 'REVIEW');
  return html.replace(/<header class="top">[\s\S]*?<\/header>/, reviewHeader)
    .replace('</head>',sharingMetadata(html,file)+'<link rel="stylesheet" href="navigation.css"></head>')
    .replace('</body>','<script src="navigation.js"></script></body>');
}
module.exports = {classes, sections, enhance};
