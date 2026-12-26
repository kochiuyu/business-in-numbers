'use strict';
(() => {
  const slides = [...document.querySelectorAll('[data-review-slide]')];
  const start = document.getElementById('review-present');
  if (!start || !slides.length) return;
  const controls = document.querySelector('.review-controls');
  const count = document.getElementById('review-count');
  const previous = document.getElementById('review-prev');
  const next = document.getElementById('review-next');
  const indexOf = id => slides.findIndex(s => s.id === id);
  const isPresenting = () => document.body.classList.contains('review-present');
  let active = 0;

  function show(index) {
    active = Math.max(0,Math.min(slides.length-1,index));
    slides.forEach((slide,i)=>{
      slide.classList.toggle('is-active',i === active);
      slide.setAttribute('aria-hidden',i === active ? 'false' : 'true');
    });
    count.textContent = `${active+1} / ${slides.length}`;
    previous.disabled = active === 0;
    next.disabled = active === slides.length-1;
    history.replaceState(null,'',`?present=1&slide=${slides[active].id}`);
    const title = slides[active].querySelector('h2');
    title.setAttribute('tabindex','-1');
    title.focus({preventScroll:true});
    window.scrollTo(0,0);
  }

  function enter(id) {
    document.body.classList.add('review-present');
    controls.hidden = false;
    show(indexOf(id));
  }

  function exit(target) {
    document.body.classList.remove('review-present');
    controls.hidden = true;
    slides.forEach(s=>{
      s.classList.remove('is-active');
      s.removeAttribute('aria-hidden');
    });
    history.replaceState(null,'',location.pathname+(target ? '#'+target.id : ''));
    if (target) {
      target.open = true;
      target.querySelector('summary').focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    } else {
      start.focus();
    }
  }

  start.addEventListener('click',()=>enter('route'));
  previous.addEventListener('click',()=>show(active-1));
  next.addEventListener('click',()=>show(active+1));
  document.getElementById('review-exit').addEventListener('click',()=>exit());

  // The next destination might be a scene currently hidden by presentation
  // mode or the separate reading exercise. Keep ordinary links native.
  document.addEventListener('click',event=>{
    if (!isPresenting() || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.hash.slice(1);
    const index = indexOf(id);
    if (index >= 0) {
      event.preventDefault();
      show(index);
    } else if (id === 'flight-case') {
      event.preventDefault();
      exit(document.getElementById(id));
    }
  });
  document.addEventListener('keydown',event=>{
    if (!isPresenting() || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const moves = {ArrowRight:active+1,PageDown:active+1,ArrowLeft:active-1,PageUp:active-1,Home:0,End:slides.length-1};
    if (Object.hasOwn(moves,event.key)) {
      event.preventDefault();
      show(moves[event.key]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      exit();
    }
  });
  const params = new URLSearchParams(location.search);
  if (params.get('present') === '1') enter(params.get('slide'));
})();
