'use strict';

(() => {
  const one = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  const root = document.documentElement;
  const query = new URL(location.href);
  const switchKey = 'cumulus.landing.language-switch.v1';
  // Keep the selected example across the two indexable language routes.
  // No personal data enters this demo. The next page consumes this state once.
  let sample = null;
  try {
    const raw = sessionStorage.getItem(switchKey);
    sessionStorage.removeItem(switchKey);
    const state = raw && JSON.parse(raw);
    if (state?.to === root.lang && Date.now() - state.created < 30000) sample = state;
  } catch {}
  const lang = root.lang;
  const t = (en, de) => lang === 'en' ? en : de;
  const requested = query.searchParams.get('lang');
  const links = all('[data-lang]');
  const base = new URL('.', document.currentScript.src);
  // Preserve bookmarks to the original query-string language switcher.
  if (requested === 'de' || requested === 'en') {
    query.searchParams.delete('lang');
    query.pathname = links.find(link => link.dataset.lang === requested).pathname;
    if (requested !== lang) {
      location.replace(query.href);
      return;
    }
    history.replaceState(null, '', query);
  }
  for (const link of links) {
    link.addEventListener('click', () => {
      link.hash = location.hash;
      try {
        sessionStorage.setItem(switchKey, JSON.stringify({
          to: link.dataset.lang, created: Date.now(), current, phone,
          cap: orders.valueAsNumber, cost: cost.valueAsNumber,
          request: !one('#request').hidden
        }));
      } catch {}
    });
  }
  const menu = one('#menu'), nav = one('#links');
  function menuState(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    one('use', menu).setAttribute('href', open ? '#cross' : '#bars');
  }
  menu.addEventListener('click', () => menuState(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) menuState(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menuState(false);
      menu.focus();
    }
  });
  menu.addEventListener('keydown', e => {
    if (nav.classList.contains('open') && e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      one('a', nav).focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.mast')) menuState(false);
  });

  const tabs = all('[data-view]');
  const gallery = one('#screen'), preview = one('#preview'), viewer = one('#viewer');
  const magnify = one('#magnify'), large = one('#large'), scroller = one('.full-image');
  const views = {
    plan: ['The sample plan finds €162 in potential monthly savings without cutting sports or travel.', 'Der Beispielplan zeigt 162 € Sparpotenzial im Monat. Sport und Reisen bleiben unangetastet.'],
    agents: ['Review the question and the tools available to your AI agent before sharing a summary.', 'Prüfe die Frage und die Werkzeuge deines KI-Agenten, bevor du eine Zusammenfassung freigibst.'],
    spending: ['Compare six months of sample spending and see which categories changed most.', 'Vergleiche sechs Monate mit Beispieldaten und erkenne die größten Veränderungen.'],
    scenarios: ['Four orders a month and €6 per home-cooked meal would save this household an average of €106.98 a month.', 'Vier Bestellungen pro Monat und 6 € pro selbst gekochter Mahlzeit würden dem Beispielhaushalt im Schnitt 106,98 € pro Monat sparen.'],
    month: ['At the simulated month-end, the household spent €110.10 less than the reference amount.', 'Am simulierten Monatsende hat der Beispielhaushalt 110,10 € weniger ausgegeben als im Vergleichszeitraum.']
  };
  let current = Number.isInteger(sample?.current) && sample.current >= 0 && sample.current < tabs.length ? sample.current : 0;
  function zoom(on) {
    magnify.setAttribute('aria-pressed', String(on));
    scroller.scrollTo(0, 0);
  }
  function display(index, focus = false) {
    current = (index + tabs.length) % tabs.length;
    const tab = tabs[current], view = tab.dataset.view, image = base.href + 'assets/' + lang + '/' + view;
    tabs.forEach((el, i) => {
      el.setAttribute('aria-selected', String(i === current));
      el.tabIndex = i === current ? 0 : -1;
    });
    const name = one('span', tab).textContent;
    const description = t(...views[view]);
    gallery.setAttribute('aria-labelledby', tab.id);
    preview.alt = description;
    preview.height = view === 'month' ? 1580 : 1860;
    preview.srcset = image + '-phone.webp?v=060-cover 810w, ' + image + '-small.webp?v=060-cover 1440w, ' + image + '.webp?v=060-cover 2340w';
    preview.src = image + '-small.webp?v=060-cover';
    one('#caption-title').textContent = name + t(' · Sample data', ' · Beispieldaten');
    one('#view-name').textContent = name;
    one('#explain').textContent = description;
    if (viewer.open) {
      zoom(false);
      large.alt = description;
      large.src = image + '.webp?v=060-cover';
    } else if (focus) tab.focus({preventScroll: true});
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => display(index)));
  all('[data-step]').forEach(btn => btn.addEventListener('click', () => display(current + Number(btn.dataset.step))));
  for (const area of [one('.dock'), viewer]) {
    area.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || (viewer.open && magnify.getAttribute('aria-pressed') === 'true')) return;
      const target = {ArrowLeft:current-1, ArrowRight:current+1, Home:0, End:tabs.length-1}[e.key];
      if (!Number.isInteger(target)) return;
      e.preventDefault();
      display(target, area !== viewer);
    });
  }
  for (const dialog of all('dialog')) {
    one('.close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }
  const inspect = () => { viewer.showModal(); display(current); };
  one('#inspect').addEventListener('click', inspect);
  one('#caption-title').addEventListener('click', inspect);
  magnify.addEventListener('click', () => zoom(magnify.getAttribute('aria-pressed') !== 'true'));
  viewer.addEventListener('close', () => zoom(false));

  const orders = one('#orders'), cost = one('#cost');
  function compute() {
    const cap = Number(orders.value), meal = Number(cost.value);
    const [avg, ...months] = KONTUR_SAMPLE[cap * 13 + meal];
    const money = amount => (amount/100).toLocaleString(t('en-GB', 'de-DE'), {style:'currency', currency:'EUR'});
    one('#limit').textContent = String(cap);
    one('#price').textContent = t('€' + meal, meal + ' €');
    cost.setAttribute('aria-valuetext', one('#price').textContent);
    one('#saving').textContent = money(avg);
    all('.bars meter').forEach((bar, index) => {
      bar.value = months[index];
      bar.nextElementSibling.textContent = money(months[index]);
      bar.setAttribute('aria-valuetext', money(months[index]));
    });
    const request = {method: 'tools/call', params: {name: 'simulate_habit', arguments: {category:'takeaway', monthly_cap:cap, replacement_minor:meal * 100}}};
    one('#rpc').textContent = JSON.stringify(request, null, 2);
  }
  for (const input of [orders, cost]) input.addEventListener('input', compute);
  for (const button of all('[data-demo]')) button.addEventListener('click', () => {
    for (const item of all('[data-demo]')) {
      item.setAttribute('aria-pressed', String(item === button));
      document.getElementById(item.dataset.demo).hidden = item !== button;
    }
  });
  const tour = one('#phone-tour'), shot = one('#phone-shot');
  const notes = all('[data-feature]', tour), place = one('#phone-place');
  let phone = 0;
  function selectPhone(index) {
    phone = (index + notes.length) % notes.length;
    notes.forEach((p, i) => { p.hidden = i !== phone; });
    const note = notes[phone];
    const title = note.firstElementChild.textContent;
    const key = note.dataset.feature;
    const src = base.href + 'assets/' + lang + '/iphone-' + key + '.webp' + (key === 'sync' ? '?v=061' : '');
    if (shot.src !== src) shot.src = src;
    shot.alt = title + t(' on iPhone, sample data.', ' auf dem iPhone, Beispieldaten.');
    place.firstElementChild.textContent = title;
    place.lastElementChild.textContent = [phone + 1, notes.length].map(n => String(n).padStart(2, '0')).join(' / ');
  }
  all('[data-jump]', tour).forEach(btn => btn.addEventListener('click', () => selectPhone(phone + Number(btn.dataset.jump))));
  tour.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || !e.target.closest('[data-jump]')) return;
    const target = ({ArrowLeft:phone - 1, ArrowRight:phone + 1, Home:0, End:notes.length - 1})[e.key];
    if (Number.isInteger(target)) { e.preventDefault(); selectPhone(target); }
  });
  let startTouch;
  shot.addEventListener('touchstart', e => {
    startTouch = e.touches.length === 1 ? e.touches[0] : null;
  }, { passive:true });
  shot.addEventListener('touchend', e => {
    if (!startTouch || e.touches.length) return;
    const dx = e.changedTouches[0].screenX - startTouch.screenX;
    const dy = e.changedTouches[0].screenY - startTouch.screenY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 2 * Math.abs(dy)) selectPhone(phone + (dx < 0 ? 1 : -1));
    startTouch = null;
  }, { passive:true });
  selectPhone(Number.isInteger(sample?.phone) && sample.phone >= 0 && sample.phone < notes.length ? sample.phone : 0);
  const install = one('#install');
  for (const link of all('[data-download]')) {
    link.addEventListener('click', e => {
      if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey || e.button !== 0) return;
      if (install.showModal && !install.open) {
        one('#install-steps').replaceChildren(...all('#steps li').map(step => step.cloneNode(true)));
        install.showModal();
        install.scrollTop = 0;
      }
    });
  }
  const openDetails = () => {
    if (location.hash === '#installation') one('#installation').open = true;
  };
  window.addEventListener('hashchange', openDetails);
  openDetails();
  let timer;
  for (const btn of all('[data-copy]')) btn.addEventListener('click', async () => {
    const el = document.getElementById(btn.dataset.copy);
    const value = el.href || el.textContent;
    const status = one('#feedback');
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = t('Copied', 'Kopiert');
      const icon = one('use', btn);
      icon.setAttribute('href', '#check');
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = ''; }, 2300);
      setTimeout(() => icon.setAttribute('href', '#copy'), 2300);
    } catch {
      window.prompt(t('Copy this text', 'Text kopieren'), value);
    }
  });
  if (sample && Number.isInteger(sample.cap) && Number.isInteger(sample.cost)) {
    orders.value = String(sample.cap);
    cost.value = String(sample.cost);
    if (sample.request === true) one('[data-demo=request]').click();
  }
  display(current);
  compute();
})();
