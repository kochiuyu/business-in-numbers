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
    .replace(/\ba\s*\/\s*b\b/g,'ab')
    .replace(/\b(one|two|left|right)[ -]tail(?:ed)?\b/g,'$1 sided')
    .replace(/x̄/g,' x bar ').replace(/p̂/g,' p hat ')
    .replace(/σ/g,' sigma ').replace(/μ/g,' mu ').replace(/α/g,' alpha ').replace(/β/g,' beta ')
    .replace(/%/g,' percent ').replace(/\bhow (?:much data|many (?:observations|records|people)) (?:do (?:i|we) |will (?:i|we) )?need\b/g,'sample size')
    .replace(/\b(?:v(?:s)?[.]?|versus)\s+/g,'vs ').replace(/\b(student|bayes)[’']s\b/g,'$1').replace(/\bprobabilities\b/g,'probability').replace(/\bh[₀0]/g,' null hypothesis ')
    .replace(/\br[ -]?(?:²|\^?2|squared)/g,'r2 ')
    .replace(/\bp[ -]?values?\b/g,'pvalue')
    .replace(/\btype[ -](?:ii|two)\b/g,'type 2').replace(/\btype[ -](?:i|one)\b/g,'type 1')
    .replace(/\bci\b/g,'confidence interval').replace(/\bse\b/g,'standard error')
    .replace(/\bsd\b/g,'standard deviation').replace(/\bdf\b/g,'degrees of freedom')
    .replace(/\b(interval|distribution|deviation|variance|coefficient|point|statistic|assumption|error|variable|test|mean|residual|probability|order|sample|rate|term|value|percentage|percentile|quantile|outlier|combination|permutation|event|week|proportion|positive|negative|margin|alert|issue|table|histogram|chart|plot|level|average|group|gap|difference)s\b/g,'$1')
    .replace(/[^\p{L}\d]+/gu,' ').trim();
  const entries = JSON.parse(document.getElementById('study-index').textContent);
  const filler = new Set('a an the of for how what when where which do does is are to i can should calculate find use my we you explain me know tell if have formula formulas equation equations example examples in with'.split(' '));
  const keywords = text => text.split(' ').filter(t=>t && !filler.has(t));
  for (const entry of entries) {
    entry.items = entry.items.map(([id,title,body,target,topics,specific])=>{
      const starts = (specific || (topics && entry.start) || '').split('|');
      const aliases = starts.map(s=>keywords(normalize(s)).join(' ')).filter(Boolean);
      const subject = normalize((topics||'')+' '+starts.join(' '));
      const text = normalize(title+' '+body+' '+subject);
      return {id,title,target,aliases,label:starts[0],subject:new Set(subject.split(' ')),heading:normalize(title),text,words:new Set(text.split(' '))};
    });
  }
  function search() {
    // Keep the comparison sign until we know whether "p" names a test result.
    // A typed cutoff should lead to interpreting a p-value, not a coincidental
    // example using 5% as an input probability.
    const query = normalize(input.value
      // In “what does p < .05 mean?”, mean is a verb. Keep it in
      // “sample mean” or “what is the mean?” where it names the topic.
      .replace(/^\s*what\s+(?:does|do)\s+(.+?)\s+mean\s*[?!.]*\s*$/i,'$1')
      .replace(/\bdoesn['’]t\b/gi,'does not')
      .replace(/\b([23])\s+(?=(?:means|averages|groups|proportions)\b)/gi,(_,count)=>count==='2'?'two ':'three ')
      .replace(/\bp(?:[ -]?value)?\s*(?:[<>]=?|[=≤≥])\s*(?:alpha\b|α|(?:\d+(?:\.\d+)?|\.\d+)\s*%?)/gi,' p-value ')
      .replace(/\b\d{1,3}(?:st|nd|rd|th)\s+(?=percentile\b)/gi,'')
      .replace(/\bdifferences? between (.+?) and (.+)/i,'$1 vs $2')
      .replace(/\binstead of\b/gi,'vs')
      .replace(/^\s*(?:can you )?help (?:me |us )?(?=\w)/i,'')
      .replace(/\b([12])[ -](?:sided|tail(?:ed)?)\b/gi,(_,count)=>count==='1'?'one sided':'two sided')
      .replace(/\b(class 0?[1-8]) (?:introduction|overview)\b/i,'$1'));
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
    const full = [], partial = [];
    for (const {n,file,part,items} of entries) {
      if (number && Number(number[1]) !== n) continue;
      const guide = file === 'equation-guide.html';
      if (wantsFormula && !terms.length && !guide) continue;
      let best = null;
      for (const item of items) {
        // Support typing part of a word while keeping complete terms precise.
        // “Mode” should never fill the list with unrelated probability models.
        const whole = terms.every(t=>item.words.has(t));
        if (!whole && !terms.every(t=>item.words.has(t) ||
          (t.length>2 && (item.text.startsWith(t) || item.text.includes(' '+t))))) continue;
        // Prefer the lesson that teaches a term over another slide which
        // mentions it. Keep explicit requests for formulas and classes direct.
        const topic = terms.length && terms.every(t=>item.subject.has(t));
        const firstDefinition = topic && item.aliases.includes(phrase);
        const score = (guide ? (wantsFormula ? 74 : 4) : 0)
          + (firstDefinition ? 31 : 0)
          + (number && !terms.length && !guide ? 26 : 0)
          + (topic ? 20 : 0)
          + (clean && (' '+item.heading+' ').includes(' '+clean+' ') ? 10 : 0)
          + (clean && item.text.includes(clean) ? 5 : 0)
          + terms.filter(t=>item.words.has(t)).length
          + 2*terms.filter(t=>item.heading.split(' ').includes(t)).length;
        if (!best || (whole && !best.whole) || (whole===best.whole && score>best.score))
          best = {whole,score,n,file,id:item.id,part:item.target||part,title:topic && item.label ? item.label : item.title};
      }
      if (best) (best.whole ? full : partial).push(best);
    }
    const matches = full.length ? full : partial;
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
      const prefix = n ? 'Class '+n+(file==='equation-guide.html'?' formula':'')
        : file==='index.html' ? 'Start here' : 'Course synthesis';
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
