// ==UserScript==
// @name         Contra Job Filter
// @match        https://contra.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function () {
  'use strict';

  const ICON_FILTER = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><!-- paste lucide target or filter icon --><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>`;
  const ICON_LIST   = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><!-- paste lucide list icon --><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`;
  const ICON_TRASH  = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><!-- paste lucide trash icon --><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;
  const ICON_COPY   = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
  const ICON_CLOSE  = `<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><!-- paste lucide x icon --><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

  // --- normalize URLs so save/delete keys always match ---
  function normalizeUrl(href) {
    if (!href) return null;
    if (href.startsWith('http')) return href;
    return 'https://contra.com' + href;
  }

  const saved = new Map(); // url -> { title, rate, date }
  const raw = GM_getValue('jobs_v2', []);
  raw.forEach(entry => saved.set(entry.url, entry));

  let filterActive = false;
  let listOpen = false;

  function persist() {
    GM_setValue('jobs_v2', [...saved.values()]);
  }

  // --- UI Shell ---
  const panel = document.createElement('div');
  panel.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 99999;
    background: #111318; color: #f0f0f0;
    border: 1px solid #2a2d36;
    border-radius: 14px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 13px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    min-width: 300px;
    user-select: none;
  `;

  // header row
  const header = document.createElement('div');
  header.style.cssText = `
    display: flex; align-items: center; gap: 6px;
    padding: 10px 12px;
  `;

  function makeBtn(label, title, extraCss = '') {
    const b = document.createElement('button');
    b.innerHTML = label;
    b.title = title;
    b.style.cssText = `
      display: flex; align-items: center; justify-content: center;
      gap: 6px; border: none; border-radius: 8px; cursor: pointer;
      padding: 6px 10px; font-size: 12px; font-weight: 500;
      color: #f0f0f0; background: #1e2128;
      transition: background 0.15s;
      ${extraCss}
    `;
    b.onmouseenter = () => b.style.background = '#2a2d36';
    b.onmouseleave = () => b.style.background = filterActive && b === toggleBtn ? '#c0392b' : '#1e2128';
    return b;
  }

  const toggleBtn = makeBtn(`${ICON_FILTER} <span>Jobs only: OFF</span>`, 'Toggle job filter', 'flex: 1;');
  const listBtn   = makeBtn(ICON_LIST, 'Show collected jobs');
  const trashBtn  = makeBtn(ICON_TRASH, 'Clear all saved jobs');

  header.append(toggleBtn, listBtn, trashBtn);

  // counter bar
  const counter = document.createElement('div');
  counter.style.cssText = `
    padding: 0 14px 8px;
    font-size: 11px; color: #555;
    border-bottom: 1px solid #1e2128;
  `;

  // dropdown list
  const urlList = document.createElement('div');
  urlList.style.cssText = `
    display: none;
    max-height: 320px; overflow-y: auto;
    padding: 8px 0;
    scrollbar-width: thin; scrollbar-color: #2a2d36 transparent;
  `;

  panel.append(header, counter, urlList);
  document.body.appendChild(panel);

  // --- Render ---
  function updateCounter() {
    counter.textContent = `${saved.size} job${saved.size !== 1 ? 's' : ''} collected`;
  }

  function renderUrls() {
    urlList.innerHTML = '';
    if (saved.size === 0) {
      urlList.innerHTML = `<div style="padding:12px 14px;color:#555">No jobs collected yet — scroll the feed.</div>`;
      return;
    }
    [...saved.values()].forEach(({ url, title, rate }) => {
      const row = document.createElement('div');
      row.style.cssText = `
        display: flex; align-items: center; gap: 8px;
        padding: 7px 14px;
        border-bottom: 1px solid #1a1c22;
      `;
      row.onmouseenter = () => row.style.background = '#1a1c22';
      row.onmouseleave = () => row.style.background = 'transparent';

      const info = document.createElement('div');
      info.style.cssText = 'flex: 1; overflow: hidden;';
      info.innerHTML = `
        <div style="font-weight:500;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e0e0e0">${title || 'Untitled'}</div>
        <div style="font-size:11px;color:#555;margin-top:2px">${rate || ''}</div>
      `;

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:4px;flex-shrink:0';

      const copyBtn = document.createElement('button');
      copyBtn.innerHTML = ICON_COPY;
      copyBtn.title = 'Copy URL';
      copyBtn.style.cssText = `background:none;border:none;cursor:pointer;color:#555;padding:3px;border-radius:4px`;
      copyBtn.onmouseenter = () => copyBtn.style.color = '#f0f0f0';
      copyBtn.onmouseleave = () => copyBtn.style.color = '#555';
      copyBtn.onclick = (e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(url);
        copyBtn.style.color = '#4ade80';
        setTimeout(() => copyBtn.style.color = '#555', 1000);
      };

      const delBtn = document.createElement('button');
      delBtn.innerHTML = ICON_CLOSE;
      delBtn.title = 'Remove';
      delBtn.style.cssText = copyBtn.style.cssText;
      delBtn.onmouseenter = () => delBtn.style.color = '#f87171';
      delBtn.onmouseleave = () => delBtn.style.color = '#555';
      delBtn.onclick = (e) => {
        e.stopPropagation();
        saved.delete(url);
        persist();
        renderUrls();
        updateCounter();
      };

      const openBtn = document.createElement('a');
      openBtn.href = url;
      openBtn.target = '_blank';
      openBtn.style.cssText = `color:#555;font-size:11px;text-decoration:none;padding:3px 6px;border-radius:4px;border:1px solid #2a2d36`;
      openBtn.textContent = 'Open';
      openBtn.onmouseenter = () => { openBtn.style.color='#f0f0f0'; openBtn.style.borderColor='#555'; };
      openBtn.onmouseleave = () => { openBtn.style.color='#555'; openBtn.style.borderColor='#2a2d36'; };

      actions.append(copyBtn, delBtn, openBtn);
      row.append(info, actions);

      // clicking row opens URL
      row.style.cursor = 'pointer';
      row.onclick = () => window.open(url, '_blank');

      urlList.appendChild(row);
    });
  }

  // --- Filter logic ---
  function isJobPost(post) {
    return !!post.querySelector('a[href^="/opportunity/"]');
  }

  function isLoaded(post) {
    return !!post.querySelector('[data-sentry-component="SocialPostBodyContent"]');
  }

  function applyFilter() {
    document.querySelectorAll('[data-sentry-source-file="SocialPost.tsx"]').forEach(post => {
      if (!isLoaded(post)) return; // skip skeletons
      if (filterActive && !isJobPost(post)) {
        post.style.visibility = 'hidden';
        post.style.height = '1px';
        post.style.overflow = 'hidden';
        post.style.margin = '0';
        post.style.padding = '0';
      } else {
        post.style.visibility = '';
        post.style.height = '';
        post.style.overflow = '';
        post.style.margin = '';
        post.style.padding = '';
      }
    });
  }

  function collectJobs() {
    document.querySelectorAll('a[href^="/opportunity/"]').forEach(link => {
      const url = normalizeUrl(link.getAttribute('href'));
      if (!url || saved.has(url)) return;

      const card = link.closest('[data-sentry-component="JobEmbedCardPrimitive"]');
      const title = card?.querySelector('.jFeQVI')?.textContent?.trim() || link.textContent?.trim() || 'Job';
      const rate  = card?.querySelector('.bucdke.jrPWok')?.textContent?.trim() || '';

      saved.set(url, { url, title, rate });
      persist();
      if (listOpen) renderUrls();
      updateCounter();
    });
  }

  // --- Events ---
  toggleBtn.addEventListener('click', () => {
    filterActive = !filterActive;
    const label = toggleBtn.querySelector('span');
    if (label) label.textContent = `Jobs only: ${filterActive ? 'ON' : 'OFF'}`;
    toggleBtn.style.background = filterActive ? '#c0392b' : '#1e2128';
    applyFilter();
  });

  listBtn.addEventListener('click', () => {
    listOpen = !listOpen;
    urlList.style.display = listOpen ? 'block' : 'none';
    listBtn.style.background = listOpen ? '#2a2d36' : '#1e2128';
    if (listOpen) renderUrls();
  });

  trashBtn.addEventListener('click', () => {
    if (!confirm(`Clear all ${saved.size} saved jobs?`)) return;
    saved.clear();
    persist();
    renderUrls();
    updateCounter();
  });

  // --- Observer ---
  let ticking = false;
  const observer = new MutationObserver(() => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      collectJobs();
      if (filterActive) applyFilter();
      ticking = false;
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });

  collectJobs();
  updateCounter();

})();