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
    const nav = Array.from(document.querySelectorAll('main nav')).at(-1);
    if (!nav) return;
    check.id = 'revision-'+check.dataset.revision;
    nav.before(check);
    check.hidden = false;
    function reveal() {
      if (location.hash === '#'+check.id) {
        check.open = true;
        check.scrollIntoView();
      }
    }
    window.addEventListener('hashchange',reveal);
    if (location.hash === '#'+check.id) window.dispatchEvent(new HashChangeEvent('hashchange'));
    for (const field of check.querySelectorAll('fieldset')) {
      field.addEventListener('change', e => {
        const correct = field.dataset.answer === e.target.value;
        field.querySelector('[role=status]').textContent = correct ? 'Correct.' : 'Check your reasoning.';
        field.querySelector('p').hidden = false;
      });
    }
    return;
  }

  const box = document.querySelector('.study-search');
  if (!box) return;
  box.hidden = false;
  const input = box.querySelector('input');
  const results = box.querySelector('ul');
  const status = box.querySelector('[role=status]');
  const normalize = s => s.toLowerCase().replace(/²/g,'2').replace(/\bp[ -]?values?\b/g,'pvalue').replace(/\b(interval|distribution|deviation|error|variable|test|mean|residual)s\b/g,'$1').replace(/[^\p{L}\d]+/gu,' ').trim();
  const entries = JSON.parse(document.getElementById('study-index').textContent);
  for (const entry of entries) {
    entry.items = entry.items.map(([id,title,body])=>({
      id,title,heading:normalize(title),text:normalize(title+' '+body)
    }));
  }
  function search() {
    const query = normalize(input.value);
    results.replaceChildren();
    results.hidden = true;
    status.textContent = '';
    if (!query) return;
    const terms = query.split(' ');
    const matches = [];
    for (const {n,file,part,items} of entries) {
      let best = null;
      for (const item of items) {
        if (!terms.every(t=>t.length === 1 ? item.text.split(' ').includes(t) : item.text.includes(t))) continue;
        const score = (!item.id ? 12 : 0)+(item.heading.includes(query)?8:0)+(item.text.includes(query)?4:0)
          +terms.filter(t=>item.heading.includes(t)).length;
        if (!best || score>best.score) best = {...item,score,n,file,part};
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
      const prefix = n ? 'Class '+n+(id?'':' equations') : 'Course synthesis';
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
