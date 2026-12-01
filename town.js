const paths = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  map: '<path d="M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21V5.5ZM9 3v15.5M15 5.5V21"/>',
  person: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  chart: '<path d="M4 4v16h16M8 16v-4m4 4V8m4 8v-6m4 6V5"/>',
  theater: '<path d="M3 4h18v5c0 6-3.8 10-9 12-5.2-2-9-6-9-12V4Zm4 5h2m6 0h2m-8 5c1.5 2 4.5 2 6 0"/>',
  shop: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10c1 2 3 2 4.5 0 1 2 3.5 2 4.5 0 1 2 3.5 2 4.5 0C18 12 20 12 21 10M10 20v-5h4v5"/>',
  pen: '<path d="m4 20 4.5-1 11-11-3.5-3.5-11 11L4 20Zm10-13.5 3.5 3.5M13 20h7"/>',
  bank: '<path d="M3 9h18l-9-5-9 5Zm2 10h14M3 21h18M6 10v7m4-7v7m4-7v7m4-7v7"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2c0-2.8 2-5 5-5h2c3 0 5 2.2 5 5v2M16 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

const coordinates = {
  plaza: [49, 57], school: [21.5, 29], research: [51.7, 24],
  theater: [81, 29.5], market: [18, 53.5], writing: [80, 54.5],
  finance: [23, 78.6], community: [70, 78.2]
};

const storageKey = 'east71-town-visited';
const visited = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) {
    for (const place of places) {
      if (saved.includes(place.id)) visited.add(place.id);
    }
  }
} catch {
  // Browsers can restrict storage in private or embedded contexts.
}

const byId = new Map(places.map(place => [place.id, place]));
const pins = document.querySelector('#pins');
const directory = document.querySelector('#directory-items');
const room = document.querySelector('#room');
const roomScroll = document.querySelector('#room-scroll');
const roomTitle = document.querySelector('#room-title');
const roomNext = document.querySelector('#room-next');
const roomClose = document.querySelector('#room-close');
let activePlace = null;
let opener = null;

function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function placeIcon(name) {
  const badge = element('span', 'place-icon');
  badge.innerHTML = icon(name);
  return badge;
}

function markVisited() {
  document.querySelector('#visited').textContent = '已探索 ' + visited.size + ' / ' + places.length + ' 个地点';
  for (const pin of pins.children) {
    pin.dataset.visited = visited.has(pin.dataset.open);
    pin.dataset.active = pin.dataset.open === activePlace?.id;
  }
}

function renderArticles(articles) {
  const shelf = element('section', 'article-shelf');
  shelf.append(element('h3', '', '「东71街日记」'));
  const list = element('div', 'articles');
  for (const [title, slug] of articles) {
    const link = element('a', 'article-link');
    link.href = 'https://mp.weixin.qq.com/s/' + slug;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', title + '，新标签页打开微信原文');
    const glyph = element('span');
    glyph.innerHTML = icon('book');
    link.append(glyph, document.createTextNode(title));
    list.append(link);
  }
  shelf.append(list);
  return shelf;
}

function renderEntry(entry) {
  const section = element('section', 'entry');
  section.append(element('h3', '', entry.title));
  if (entry.meta) section.append(element('p', 'entry-meta', entry.meta));
  if (entry.copy) section.append(element('p', 'entry-copy', entry.copy));
  if (entry.points) {
    const list = element('ul');
    for (const point of entry.points) list.append(element('li', '', point));
    section.append(list);
  }
  if (entry.room) {
    const action = element('button', 'entry-action', entry.linkLabel);
    action.type = 'button';
    action.dataset.open = entry.room;
    section.append(action);
  }
  return section;
}

function openRoom(id, trigger, syncHash = true) {
  const place = byId.get(id);
  if (!place) return;
  if (!room.open) opener = trigger || pins.querySelector('[data-open="' + id + '"]');
  activePlace = place;
  visited.add(id);
  try { localStorage.setItem(storageKey, JSON.stringify([...visited])); } catch {}
  room.dataset.tone = place.tone;
  document.querySelector('#room-category').textContent = place.category;
  roomTitle.textContent = place.title;
  document.querySelector('#room-icon').innerHTML = icon(place.icon);
  roomScroll.replaceChildren(element('p', 'room-intro', place.intro));
  if (place.articles) roomScroll.append(renderArticles(place.articles));
  for (const entry of place.entries) roomScroll.append(renderEntry(entry));
  const next = places[(places.indexOf(place) + 1) % places.length];
  roomNext.textContent = '去' + next.title;
  roomNext.dataset.open = next.id;
  if (syncHash) setHash('#room-' + id);
  if (!room.open) room.showModal();
  roomScroll.scrollTop = 0;
  roomTitle.focus({ preventScroll: true });
  markVisited();
}

function setHash(hash) {
  try { history.replaceState(null, '', location.pathname + location.search + hash); } catch {}
}

function handleHash() {
  const id = location.hash.startsWith('#room-') ? location.hash.slice(6) : '';
  if (byId.has(id)) openRoom(id, null, false);
  else if (room.open) room.close();
}

for (const placeholder of document.querySelectorAll('[data-icon]')) {
  placeholder.innerHTML = icon(placeholder.dataset.icon);
}

for (const place of places) {
  const pin = element('button', 'pin');
  pin.type = 'button';
  pin.dataset.open = place.id;
  pin.dataset.tone = place.tone;
  pin.setAttribute('aria-haspopup', 'dialog');
  const [x, y] = coordinates[place.id];
  pin.style.setProperty('--x', x + '%');
  pin.style.setProperty('--y', y + '%');
  pin.append(placeIcon(place.icon), element('span', 'pin-label', place.title));
  pins.append(pin);

  const tile = element('button', 'directory-item');
  tile.type = 'button';
  tile.dataset.open = place.id;
  tile.dataset.tone = place.tone;
  tile.setAttribute('aria-haspopup', 'dialog');
  const labels = element('span');
  labels.append(element('strong', '', place.title), element('small', '', place.category));
  tile.append(placeIcon(place.icon), labels);
  directory.append(tile);
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-open]');
  if (trigger) openRoom(trigger.dataset.open, trigger);
});
roomClose.addEventListener('click', () => room.close());
document.querySelector('#room-back').addEventListener('click', () => {
  opener = pins.querySelector('[data-open="' + activePlace.id + '"]');
  room.close();
  document.querySelector('#town-map').scrollIntoView();
});
room.addEventListener('click', event => {
  if (event.target === room) room.close();
});
room.addEventListener('close', () => {
  activePlace = null;
  if (location.hash.startsWith('#room-')) setHash('');
  markVisited();
  opener?.focus({ preventScroll: true });
  opener = null;
});
window.addEventListener('hashchange', handleHash);
markVisited();
handleHash();
