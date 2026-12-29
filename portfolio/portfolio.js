(() => {
  'use strict';
  const one = (query, el = document) => el.querySelector(query);
  const nav = one('#navigation');
  const menu = one('.menu');
  const mast = one('.mast');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => one(a.hash));
  one('#year').textContent = new Date().getFullYear();
  function showNav(open) {
    nav.classList.toggle('active',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click',event => {
    const opening=!nav.classList.contains('active');
    showNav(opening);
    if (opening && !event.detail) links[0].focus();
  });
  document.addEventListener('click',e => {
    if (!menu.contains(e.target)) showNav(false);
  });
  document.addEventListener('focusin',e => {
    if (!mast.contains(e.target)) showNav(false);
  });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && nav.classList.contains('active')) {
      showNav(false);
      menu.focus();
    }
  });
  matchMedia('(max-width:760px)').addEventListener('change',() => showNav(false));
  let lastIndex = -1, scrollFrame = null;
  function currentSection() {
    scrollFrame = null;
    const top = mast.offsetHeight + Math.min(innerHeight * .28, 190);
    let now = 0;
    sections.forEach((el,index) => { if (el.getBoundingClientRect().top <= top) now = index; });
    if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) now = links.length-1;
    if (now === lastIndex) return;
    links.forEach((a,i) => i === now ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
    lastIndex = now;
  }
  const schedule = () => {if (!scrollFrame) scrollFrame = requestAnimationFrame(currentSection)};
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  currentSection();

  const dialog = one('#detail');
  const body = one('#detail-content');
  const demoBase = 120;
  function startDemo() {
    const events = new Map();
    const a = one('#refund-a'), b = one('#refund-b'), note = one('#event-note');
    const format = amount => '$' + amount.toFixed(2);
    function apply(id,amount) {
      if (events.has(id)) {
        note.textContent = 'Duplicate ignored. Refund ' + id + ' already exists, so the total stays at ' + one('#balance').value + '.';
        return;
      }
      events.set(id,amount);
      one('#event-'+id.toLowerCase()).hidden=false;
      const net=demoBase - [...events.values()].reduce((sum,value)=>sum+value,0);
      one('#balance').value=format(net);
      (id==='A'?a:b).textContent='Replay refund '+id;
      b.disabled = false;
      note.textContent=id==='A' ? 'Refund A recorded. Replay it to test duplicate handling.' : 'Refund B has a new ID, so both refunds count. Replaying either one is safe.';
    }
    a.addEventListener('click',()=>apply('A',30));
    b.addEventListener('click',()=>apply('B',15));
    one('#restart').addEventListener('click',()=>{
      events.clear();
      one('#event-a').hidden = one('#event-b').hidden = true;
      a.textContent='Apply refund A';
      b.textContent='Apply refund B';
      b.disabled=true;
      one('#balance').value=format(demoBase);
      note.textContent='Order reset. Apply the first refund to update the total.';
    });
  }
  document.querySelectorAll('[data-project]').forEach(button => {
    const key=button.dataset.project;
    const title=button.textContent.trim();
    button.insertAdjacentHTML('beforeend','<svg class="icon" aria-hidden="true"><use href="#plus"/></svg>');
    button.addEventListener('click',()=>{
      one('#detail-title').textContent=title;
      one('#detail-type').textContent=one('.eyebrow',button.closest('article')).textContent;
      body.replaceChildren(one('template#'+key).content.cloneNode(true));
      if (key==='refunds') startDemo();
      dialog.showModal();
      dialog.scrollTop=0;
    });
  });
  one('.close',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{ if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close',()=>body.replaceChildren());

  const copy = one('#copy');
  const feedback = one('#feedback');
  let timer;
  copy.addEventListener('click', async () => {
    clearTimeout(timer);
    const email=one('.email-line a');
    try {
      await navigator.clipboard.writeText(email.textContent);
      one('use',copy).setAttribute('href','#tick');
      feedback.textContent='Email copied';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(email);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent='Email selected. Use Copy to save it.';
    }
    timer=setTimeout(()=>{
      one('use',copy).setAttribute('href','#copy-icon');
      feedback.textContent='';
    },2600);
  });
})();
