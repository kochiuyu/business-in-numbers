'use strict';
(() => {
  const exercise = document.getElementById('flight-case');
  if (exercise) {
    const showExercise = () => {
      if (location.hash === '#flight-case') exercise.open = true;
    };
    showExercise();
    window.addEventListener('hashchange',showExercise);
    return;
  }
  const check = document.querySelector('.study-panel[data-revision]');
  if (check) {
    // Keep the explanation below the options so a retry never shifts the
    // next choice. With scripts off, CSS reveals the selected hint in place.
    for (const field of check.querySelectorAll('fieldset')) {
      const status = field.querySelector('[role=status]');
      function explain() {
        const input = field.querySelector('input:checked');
        status.replaceChildren();
        if (input) {
          const note = input.closest('label').querySelector('.study-reason');
          const text = document.createElement('p');
          text.className = input.value === field.dataset.checkKey ? 'study-correct' : 'study-retry';
          text.append(...note.cloneNode(true).childNodes);
          status.append(text);
        }
      }
      field.classList.add('study-live');
      field.addEventListener('change', explain);
      window.addEventListener('pageshow', explain);
      explain();
    }
    return;
  }

  const box = document.querySelector('.study-search');
  if (!box) return;
  box.hidden = false;
  const input = box.querySelector('input');
  const results = box.querySelector('ul');
  const status = box.querySelector('[role=status]');
  // Normalize both what the learner types and what the slide actually says.
  const normalize = text => text.toLowerCase()
    .replace(/x̄/g,' x bar ').replace(/p̂/g,' p hat ')
    .replace(/σ/g,' sigma ').replace(/μ/g,' mu ').replace(/α/g,' alpha ').replace(/β/g,' beta ')
    .replace(/%/g,' percent ').replace(/\bhow (?:much data|many (?:observations|records|people)) (?:do (?:i|we) |will (?:i|we) )?need\b/g,'sample size')
    .replace(/\b(?:v(?:s)?[.]?|versus)\s+/g,'vs ').replace(/\b(student|bayes)[’']s\b/g,'$1').replace(/\bprobabilities\b/g,'probability').replace(/\bh[₀0]/g,' null hypothesis ')
    .replace(/\br[ -]?(?:²|\^?2|squared)/g,'r2 ')
    .replace(/\bp[ -]?values?\b/g,'pvalue')
    .replace(/\btype[ -](?:ii|two)\b/g,'type 2').replace(/\btype[ -](?:i|one)\b/g,'type 1')
    .replace(/\bci\b/g,'confidence interval').replace(/\bse\b/g,'standard error')
    .replace(/\bsd\b/g,'standard deviation').replace(/\bdf\b/g,'degrees of freedom')
    .replace(/\b(interval|distribution|deviation|error|variable|test|mean|residual|probability|order|sample|rate|term|value|percentage|percentile|quantile|outlier|combination|permutation|event|week|proportion)s\b/g,'$1')
    .replace(/[^\p{L}\d]+/gu,' ').trim();
  const entries = JSON.parse(document.getElementById('study-index').textContent);
  const filler = new Set('a an the of for how what when where which do does is are to i can should calculate find use my we you explain me formula formulas equation equations example examples in with'.split(' '));
  const keywords = text => text.split(' ').filter(t=>t && !filler.has(t));
  for (const entry of entries) {
    const starts = entry.start?.split('|') || [];
    entry.label = starts[0];
    entry.aliases = starts.map(s=>keywords(normalize(s)).join(' ')).filter(Boolean);
    entry.items = entry.items.map(([id,title,body,target,topics])=>{
      const subject = topics ? normalize(topics+' '+starts.join(' ')) : '';
      const text = normalize(title+' '+body+' '+subject);
      return {id,title,target,subject:new Set(subject.split(' ')),heading:normalize(title),text,words:new Set(text.split(' '))};
    });
  }
  function search() {
    const query = normalize(input.value);
    results.replaceChildren();
    results.hidden = true;
    status.textContent = '';
    if (!query) return;
    const wantsFormula = /\b(?:formulas?|equations?)\b/.test(query);
    const number = query.match(/\bclass 0?([1-8])\b/);
    const clean = number ? query.replace(number[0],'').trim() : query;
    const terms = keywords(clean);
    const phrase = terms.join(' ');
    if (!terms.length && !number && !wantsFormula) return;
    const matches = [];
    for (const {n,file,part,items,label,aliases} of entries) {
      if (number && Number(number[1]) !== n) continue;
      const guide = file === 'equation-guide.html';
      if (wantsFormula && !terms.length && !guide) continue;
      let best = null;
      for (const item of items) {
        if (!terms.every(t=>item.words.has(t) || (t.length>2 && item.text.includes(t)))) continue;
        // Prefer the lesson that teaches a term over another slide which
        // mentions it. Keep explicit requests for formulas and classes direct.
        const topic = terms.length && terms.every(t=>item.subject.has(t));
        const firstDefinition = topic && aliases.includes(phrase);
        const score = (guide ? (wantsFormula ? 74 : 4) : 0)
          + (firstDefinition ? 31 : 0)
          + (number && !terms.length && !guide ? 26 : 0)
          + (topic ? 20 : 0)
          + (clean && (' '+item.heading+' ').includes(' '+clean+' ') ? 10 : 0)
          + (clean && item.text.includes(clean) ? 5 : 0)
          + terms.filter(t=>item.words.has(t)).length
          + 2*terms.filter(t=>item.heading.split(' ').includes(t)).length;
        if (!best || score>best.score) best = {...item,score,n,file,part:item.target||part,title:topic && label && n ? label : item.title};
      }
      if (best) matches.push(best);
    }
    matches.sort((a,b)=>b.score-a.score);
    if (!matches.length) {
      status.textContent = 'No match. Try a shorter term, such as “mean”.';
      return;
    }
    status.textContent = matches.length>6 ? 'Showing the first 6 of '+matches.length+' matches. Type more to narrow the list.' :
      matches.length+' '+(matches.length===1?'match':'matches');
    for (const {id,title,n,file,part} of matches.slice(0,6)) {
      const li = document.createElement('li');
      function link(text,href) {
        const a = document.createElement('a');
        a.textContent = text;
        a.href = href;
        li.append(a);
      }
      const prefix = n ? 'Class '+n+(file==='equation-guide.html'?' formula':'') : 'Course synthesis';
      link(prefix+' · '+title,file+'#'+part);
      if (id) {
        link('Slide →',file+'?present=1&slide='+encodeURIComponent(id));
        li.lastChild.setAttribute('aria-label','Open slide: '+title);
      }
      results.append(li);
    }
    results.hidden = false;
  }
  input.addEventListener('input',search);
  window.addEventListener('pageshow',search);
})();
