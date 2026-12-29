'use strict';

(() => {
  const one = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  const root = document.documentElement;
  const query = new URL(location.href);
  const preference = 'kontur.interface.language.v1';
  const saved = () => { try { return localStorage.getItem(preference); } catch { return null; } };
  let lang = (query.searchParams.get('lang') || saved()) === 'de' ? 'de' : 'en';
  const t = (en, de) => lang === 'en' ? en : de;
  const text = all('[data-de]').map(node => [node, node.textContent, node.dataset.de]);
  const labels = all('[data-label-de]').map(node => [node, node.getAttribute('aria-label'), node.dataset.labelDe]);
  const title = document.title;
  const desc = one('[name=description]');
  const description = desc.content;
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
  let current = 0;
  function zoom(on) {
    magnify.setAttribute('aria-pressed', String(on));
    scroller.scrollTo(0, 0);
  }
  function display(index, focus = false) {
    current = (index + tabs.length) % tabs.length;
    const tab = tabs[current], view = tab.dataset.view, image = 'assets/' + lang + '/' + view;
    tabs.forEach((el, i) => {
      el.setAttribute('aria-selected', String(i === current));
      el.tabIndex = i === current ? 0 : -1;
    });
    const name = one('span', tab).textContent;
    const description = t(...views[view]);
    gallery.setAttribute('aria-labelledby', tab.id);
    preview.alt = description;
    preview.height = view === 'month' ? 1580 : 1860;
    preview.srcset = image + '-phone.webp?v=052 810w, ' + image + '-small.webp?v=052 1440w, ' + image + '.webp?v=052 2340w';
    preview.src = image + '-small.webp?v=052';
    one('#caption-title').textContent = name + t(' · Sample data', ' · Beispieldaten');
    one('#view-name').textContent = name;
    one('#explain').textContent = description;
    if (viewer.open) {
      zoom(false);
      large.alt = description;
      large.src = image + '.webp?v=052';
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
  function translate() {
    root.lang = lang;
    one('#journal-demo').href = 'journal/Cumulus-Reader.html'+t('?v=052', '?lang=de&v=052');
    for (const provider of ['finanze','rails']) one('#show-'+provider).href = one('#journal-demo').getAttribute('href')+'#'+provider;
    document.title = t(title, 'Cumulus für Mac — Finanzen mit KI-Agenten. Die Daten gehören dir.');
    desc.content = t(description, 'Die API-first-Banking-App für Mac. Verbinde KI-Agenten über acht lokale MCP-Werkzeuge mit deinen Finanzdaten. Vergleiche Ausgaben und teste deinen Plan.');
    text.forEach(([node, en, de]) => { node.textContent = t(en, de); });
    labels.forEach(([node, en, de]) => node.setAttribute('aria-label', t(en, de)));
    all('[data-lang]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
    display(current);
    compute();
  }
  all('[data-lang]').forEach(button => button.addEventListener('click', () => {
    lang = button.dataset.lang;
    try { localStorage.setItem(preference, lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(null, '', url);
    translate();
  }));
  translate();
})();
