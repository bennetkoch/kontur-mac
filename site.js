'use strict';

const one = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => Array.from(root.querySelectorAll(query));

const views = {
  ausgaben: {
    title: 'Wohin geht dein Geld?',
    description: 'Vergleiche die letzten sechs Monate und sieh, welche Ausgaben sich verändert haben.',
    alt: 'Ausgaben im Beispielhaushalt. Balken zeigen die Monatswerte von Juni bis November.',
    height: 930
  },
  plan: {
    title: 'Was soll bleiben, wie es ist?',
    description: 'Im Beispiel bleiben Sport und Reisen unangetastet. Für Lieferdienste, Shopping und Restaurants schlägt Kontur Monatslimits vor.',
    alt: 'Beispiel für einen Sparplan. Das Ziel liegt bei 150 Euro, das berechnete Potenzial bei 162 Euro im Monat.',
    height: 930
  },
  szenarien: {
    title: 'Was wäre, wenn du öfter selbst kochst?',
    description: 'Ersetze einzelne Bestellungen und rechne die Lebensmittel gleich mit ein. Kontur prüft, wie der Plan in den vergangenen Monaten abgeschnitten hätte.',
    alt: 'Szenario mit drei Restaurantbesuchen und sechs Lieferbestellungen weniger. Die Kosten für Alternativen sind eingerechnet.',
    height: 790
  },
  monat: {
    title: 'Hat dein Plan funktioniert?',
    description: 'Vergleiche am Monatsende deine tatsächlichen Ausgaben mit den Limits, die du dir vorher gesetzt hast.',
    alt: 'Fiktives Monatsende. Die Ausgaben in den geplanten Kategorien liegen 110,10 Euro unter dem Vergleichswert.',
    height: 790
  }
};

const tabs = all('[role="tab"]');
const panel = one('#screen');
const screenshot = one('#preview');
const viewer = one('#viewer');
const full = one('.full-image');
const large = one('#large');
const zoom = one('#zoom');
let current = 0;
let frame;

function setZoom(enabled) {
  full.classList.toggle('zoomed', enabled);
  zoom.setAttribute('aria-pressed', String(enabled));
  full.scrollTo(0, 0);
}

function syncLarge() {
  const tab = tabs[current];
  const data = views[tab.dataset.view];
  one('#large-title').textContent = tab.textContent.trim();
  large.alt = data.alt;
  large.height = data.height;
  large.src = 'assets/' + tab.dataset.view + '.webp';
  setZoom(false);
}

function select(index, focusTab = false) {
  current = (index + tabs.length) % tabs.length;
  const tab = tabs[current];
  const key = tab.dataset.view;
  const data = views[key];
  tabs.forEach((item, i) => {
    item.tabIndex = i === current ? 0 : -1;
    item.setAttribute('aria-selected', String(i === current));
  });
  panel.setAttribute('aria-labelledby', tab.id);
  if (focusTab) tab.focus({preventScroll:true});
  screenshot.alt = data.alt;
  const src = 'assets/' + key;
  screenshot.height = data.height * 2;
  screenshot.srcset = src + '-small.webp 1170w, ' + src + '.webp 2340w';
  screenshot.src = src + '.webp';
  one('#view-title').textContent = data.title;
  one('#view-copy').textContent = data.description;
  if (viewer.open) syncLarge();
}

tabs.forEach((tab, index) => tab.addEventListener('click', () => select(index)));
all('[data-step]').forEach(button => button.addEventListener('click', () =>
  select(current + Number(button.dataset.step))
));
for (const area of [one('.tabs'), viewer]) {
  area.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || (viewer.open && full.classList.contains('zoomed') && full.contains(event.target))) return;
    const destination = {ArrowLeft: current-1, ArrowRight: current+1, Home: 0, End: tabs.length-1}[event.key];
    if (typeof destination !== 'number') return;
    event.preventDefault();
    select(destination, area !== viewer);
  });
}
for (const dialog of all('dialog')) {
  one('.dialog-close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
}
function openPreview() {
  syncLarge();
  if (viewer.showModal) viewer.showModal();
  else window.location.assign(large.src);
}
for (const button of all('.enlarge,.screen-shot')) button.addEventListener('click',openPreview);
zoom.addEventListener('click', () => setZoom(!full.classList.contains('zoomed')));
large.addEventListener('click', () => setZoom(!full.classList.contains('zoomed')));
viewer.addEventListener('close', () => setZoom(false));

const install = one('#install');
one('#install-steps').append(...all('#steps li').map(step => step.cloneNode(true)));
for (const button of all('[data-download]')) {
  button.addEventListener('click', event => {
    if (event.metaKey || event.shiftKey || event.altKey || event.ctrlKey || event.button !== 0) return;
    // The normal link downloads the file even if JavaScript is disabled.
    if (install.showModal && !install.open) {
      install.showModal();
      install.scrollTop = 0;
    }
  });
}

one('.mobile-copy').hidden = false;
let messageTimeout;
async function copy(button) {
  const link = button.dataset.copy !== 'hash';
  const value = button.dataset.copy === 'page' ? one('link[rel=canonical]').href :
    link ? one('[data-download]').href : one('.checksum code').textContent;
  try {
    await navigator.clipboard.writeText(value);
    if (link) {
      const label = one('span', button) || button;
      label.textContent = 'Link kopiert';
      clearTimeout(button.resetLabel);
      button.resetLabel = setTimeout(() => { label.textContent = 'Link kopieren'; }, 2100);
    } else {
      clearTimeout(messageTimeout);
      one('#notice').textContent = 'Prüfsumme kopiert';
      messageTimeout = setTimeout(() => { one('#notice').textContent = ''; }, 2300);
    }
  } catch {
    window.prompt(link ? 'Link kopieren' : 'Prüfsumme kopieren', value);
  }
}
all('[data-copy]').forEach(button => button.addEventListener('click', () => copy(button)));

const art = one('.art');
const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
art.addEventListener('pointermove', event => {
  if (!fine.matches) return;
  const rect = art.getBoundingClientRect();
  const x = (event.clientX-rect.left)/rect.width - .5;
  const y = (event.clientY-rect.top)/rect.height - .5;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    art.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
    art.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
  });
});
function rest() {
  cancelAnimationFrame(frame);
  art.style.removeProperty('--ry');
  art.style.removeProperty('--rx');
}
art.addEventListener('pointerleave', rest);
fine.addEventListener('change', rest);
