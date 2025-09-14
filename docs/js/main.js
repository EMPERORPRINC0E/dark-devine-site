async function fetchJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => (node[k] = v));
  for (const c of children) {
    if (typeof c === 'string') node.appendChild(document.createTextNode(c));
    else if (c) node.appendChild(c);
  }
  return node;
}

function fmtInt(n) { try { return Intl.NumberFormat().format(n); } catch { return String(n); } }

async function showChannels() {
  const data = await fetchJSON('data/channel.json');
  const grid = el('div', { className: 'grid' });
  (data.items || []).forEach(it => {
    const title = it.snippet?.title || it.id;
    const subs = it.statistics?.subscriberCount ? `${fmtInt(it.statistics.subscriberCount)} subs` : '';
    const vids = it.statistics?.videoCount ? `${fmtInt(it.statistics.videoCount)} videos` : '';
    const stats = [subs, vids].filter(Boolean).join(' • ');
    grid.appendChild(el('div', { className: 'card' },
      el('h3', {}, title),
      el('div', { className: 'meta' }, stats)
    ));
  });
  return grid;
}

async function showPlaylists() {
  const data = await fetchJSON('data/playlists.json');
  const grid = el('div', { className: 'grid' });
  (data.items || []).forEach(it => {
    const title = it.snippet?.title || it.id;
    const count = it.contentDetails?.itemCount ? `${fmtInt(it.contentDetails.itemCount)} items` : '';
    grid.appendChild(el('div', { className: 'card' },
      el('h3', {}, title),
      el('div', { className: 'meta' }, count)
    ));
  });
  return grid;
}

async function showVideos() {
  const data = await fetchJSON('data/videos.json');
  const grid = el('div', { className: 'grid' });
  (data.items || []).forEach(it => {
    const title = it.snippet?.title || it.id;
    const views = it.statistics?.viewCount ? `${fmtInt(it.statistics.viewCount)} views` : '';
    grid.appendChild(el('div', { className: 'card' },
      el('h3', {}, title),
      el('div', { className: 'meta' }, views)
    ));
  });
  return grid;
}

async function showFinance() {
  const data = await fetchJSON('data/finance/summary.json');
  const grid = el('div', { className: 'grid' });
  (data.channels || []).forEach(ch => {
    const id = ch.channelId || 'Channel';
    const s7 = ch.last7Days || { avgPerDay: {}, totals: {} };
    const s28 = ch.last28Days || { avgPerDay: {}, totals: {} };
    const rev7 = s7.avgPerDay?.estimatedRevenue;
    const views7 = s7.avgPerDay?.views;
    const watchMin7 = s7.avgPerDay?.watchTimeMinutes;
    const lines = [];
    if (rev7 !== undefined) lines.push(`$${Number(rev7).toFixed(2)} avg/day`);
    if (views7 !== undefined) lines.push(`${fmtInt(views7)} views/day`);
    if (watchMin7 !== undefined) lines.push(`${fmtInt(watchMin7)} min/day`);
    grid.appendChild(el('div', { className: 'card' },
      el('h3', {}, id),
      el('div', { className: 'meta' }, lines.join(' • '))
    ));
  });
  return grid;
}

async function render(view) {
  const mount = document.getElementById('content');
  mount.innerHTML = 'Loading...';
  try {
    let node;
    if (view === 'playlists') node = await showPlaylists();
    else if (view === 'videos') node = await showVideos();
    else if (view === 'finance') node = await showFinance();
    else node = await showChannels();
    mount.innerHTML = '';
    mount.appendChild(node);
  } catch (e) {
    mount.innerHTML = 'Failed to load data. Build the site exports first.';
    console.error(e);
  }
}

function setActive(view) {
  document.querySelectorAll('nav button').forEach(btn => {
    if (btn.dataset.view === view) btn.classList.add('active');
    else btn.classList.remove('active');
  });
}

async function applySiteConfig() {
  try {
    const cfg = await fetchJSON('data/site.json');
    if (cfg?.title) document.title = cfg.title;
    const brand = document.querySelector('a.brand');
    if (brand) {
      if (cfg?.brand?.name) brand.textContent = cfg.brand.name;
      if (cfg?.brand?.url) brand.href = cfg.brand.url;
      brand.title = cfg?.brand?.name || brand.title;
    }
    const h1 = document.querySelector('h1');
    if (h1 && cfg?.title) h1.textContent = cfg.title;
  } catch (e) {
    // ignore missing config
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  await applySiteConfig();
  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => {
      setActive(btn.dataset.view);
      render(btn.dataset.view);
    });
  });
  setActive('channels');
  render('channels');
});
