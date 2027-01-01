'use strict';

(() => {
  const one = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  const root = document.documentElement;
  const query = new URL(location.href);
  const switchKey = 'cumulus.landing.language-switch.v2';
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
          step,
          view: one('[data-demo][aria-pressed=true]').dataset.demo,
          details: one('#agent-details').open,
          source: one('[data-source][aria-pressed=true]').dataset.source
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
    plan: ['Income, spending and the latest agent analysis from the sample workspace.', 'Einnahmen, Ausgaben und die letzte Agentenanalyse des Beispielbereichs.'],
    agents: ['Review the question and the tools available to your AI agent before sharing a summary.', 'Prüfe die Frage und die Werkzeuge deines KI-Agenten, bevor du eine Zusammenfassung freigibst.'],
    spending: ['Compare six months of sample spending and see which categories changed most.', 'Vergleiche sechs Monate mit Beispieldaten und erkenne die größten Veränderungen.'],
    scenarios: ['An agent dashboard with delivery spending and a monthly cap of €150.', 'Ein Agenten-Dashboard mit Lieferausgaben und einem Monatslimit von 150 €.'],
    month: ['Monthly spending and goal progress calculated from the sample records.', 'Monatsausgaben und Zielerreichung aus den Beispielbuchungen.']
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
    preview.srcset = image + '-phone.webp?v=070-boards 810w, ' + image + '-small.webp?v=070-boards 1440w, ' + image + '.webp?v=070-boards 2340w';
    preview.src = image + '-small.webp?v=070-boards';
    one('#caption-title').textContent = name + t(' · Sample data', ' · Beispieldaten');
    one('#view-name').textContent = name;
    one('#explain').textContent = description;
    if (viewer.open) {
      zoom(false);
      large.alt = description;
      large.src = image + '.webp?v=070-boards';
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

  const prompts = all('[data-step-board]');
  const replies = cumulusBoardDemo(lang);
  let step = 0;
  function showStep(index) {
    step = index;
    prompts.forEach((button, n) => button.setAttribute('aria-pressed', String(n === step)));
    const { request, reply } = replies[step];
    const draft = replies[1].request.params.arguments;
    const goal = replies[2].reply.dashboard.blocks[0];
    const rows = goal.observations.slice(-3);
    const october = rows[1];
    const money = n => (n / 100).toLocaleString(t('en-GB', 'de-DE'), { style: 'currency', currency: 'EUR' });
    const newBoard = step === 1;
    const checking = step === 2;
    const amount = newBoard ? goal.amount_minor : checking ? -october.headroom_minor : reply.monthly_effect_minor;
    const topic = newBoard ? t('Monthly delivery limit', 'Monatslimit für Lieferdienste') :
      checking ? t('Over the limit in October', 'Im Oktober über dem Limit') :
      t('Potential savings per month', 'Mögliche Ersparnis pro Monat');
    one('.answer-label').textContent = topic;
    one('#saving').textContent = money(amount);
    one('#saving').setAttribute('aria-label', topic + ', ' + money(amount));
    one('#sample-bars').hidden = newBoard;
    one('.board-tip').hidden = !newBoard;
    one('#next-action').textContent = draft.blocks[4].text;
    one('#example-download').hidden = !newBoard;
    one('#demo-explanation').textContent = newBoard ? draft.blocks[0].text : checking ?
      t('The bars show actual delivery spending. September and October were over budget. November is provisional because one entry is still open.',
        'Die Balken zeigen die Lieferausgaben. September und Oktober lagen über dem Limit. Wegen eines offenen Postens ist November noch vorläufig.') :
      t('With €6 per home-cooked dinner, this household could save €106.98 a month on average. This is a simulation.',
        'Bei 6 € je selbst gekochtem Essen würde der Haushalt im Schnitt 106,98 € im Monat sparen. Das ist eine Simulation.');
    const values = newBoard ? [
      [t('Dashboard', 'Dashboard'), draft.title],
      [t('Blocks', 'Bausteine'), String(draft.blocks.length)],
      [t('Saved in', 'Gespeichert in'), t('Sample session', 'Beispielsitzung')]
    ] : checking ? [
      [t('October spending', 'Ausgaben im Oktober'), money(october.actual_minor)],
      [t('Monthly limit', 'Monatslimit'), money(goal.amount_minor)],
      [t('Over limit', 'Über dem Limit'), money(-october.headroom_minor)]
    ] : [
      [t('Monthly savings', 'Monatliche Ersparnis'), money(reply.monthly_effect_minor)],
      [t('Monthly goal', 'Monatsziel'), money(reply.owner_constraints.target_minor)],
      [t('Keep unchanged', 'Unverändert'), t('Sports, travel', 'Sport, Reisen')]
    ];
    all('#sample-fields div').forEach((el, n) => {
      one('dt', el).textContent = values[n][0];
      one('dd', el).textContent = values[n][1];
    });
    one('#agent-response').textContent = JSON.stringify(reply, null, 2);
    if (!newBoard) all('.bars meter').forEach((bar, n) => {
      const current = checking ? rows[n].actual_minor : reply.simulation[n].effect_minor;
      bar.value = current;
      bar.nextElementSibling.textContent = money(current);
      bar.setAttribute('aria-valuetext', money(current));
    });
    one('#rpc').textContent = JSON.stringify(request, null, 2);
    one('#request pre').scrollTop = 0;
    one('#agent-details pre').scrollTop = 0;
  }
  prompts.forEach((button, index) => {
    button.addEventListener('click', () => showStep(index));
  });
  function choose(button, group) {
    for (const item of group) {
      item.setAttribute('aria-pressed', String(item === button));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== button;
    }
  }
  const demoViews = all('[data-demo]');
  for (const button of demoViews) button.addEventListener('click', () => choose(button, demoViews));
  const sources = all('[data-source]');
  const commands = {
    demo: 'codex mcp add cumulus-sample -- /Applications/Cumulus.app/Contents/MacOS/Kontur --agent-demo',
    file: 'codex mcp add cumulus-import -- /Applications/Cumulus.app/Contents/MacOS/Kontur --companion',
    personal: 'codex mcp add cumulus -- /Applications/Cumulus.app/Contents/MacOS/Kontur --personal'
  };
  for (const button of sources) button.addEventListener('click', () => {
    choose(button, sources);
    one('#command').textContent = commands[button.dataset.source];
    one('[data-copy=command] use').setAttribute('href', '#copy');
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
    const src = base.href + 'assets/' + lang + '/iphone-' + key + '.webp?v=070-boards';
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
  if (sample && Number.isInteger(sample.step) && sample.step >= 0 && sample.step < prompts.length) {
    step = sample.step;
    demoViews.find(item => item.dataset.demo === sample.view)?.click();
    one('#agent-details').open = sample.details === true;
    sources.find(item => item.dataset.source === sample.source)?.click();
  }
  display(current);
  showStep(step);
  function showAgentView() {
    if (location.hash !== '#agent-view') return;
    one('[data-demo=agent-view]').click();
    one('#demo').scrollIntoView({ behavior: 'instant' });
    history.replaceState(null, '', '#demo');
  }
  window.addEventListener('hashchange', showAgentView);
  showAgentView();
})();
