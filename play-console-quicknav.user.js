// ==UserScript==
// @name         Play Console Quick Nav
// @namespace    yannickpulver
// @version      1.4
// @description  Pin the links that actually matter to the top of the Play Console sidebar
// @match        https://play.google.com/console/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const GROUPS = [
    ['App', [
      ['Store listing', 'main-store-listing', 'storefront'],
      ['App signing', 'keymanagement', 'key'],
    ]],
    ['Releases', [
      ['Internal testing', 'tracks/internal-testing', 'science'],
      ['Closed testing', 'closed-testing', 'lock'],
      ['Open testing', 'tracks/open-testing', 'public'],
      ['Production', 'tracks/production', 'rocket_launch'],
    ]],
  ];

  const style = document.createElement('style');
  style.textContent = `
    #pc-quicknav { margin: 4px 0 8px; padding-bottom: 8px; border-bottom: 1px solid var(--qn-sep); }
    #pc-quicknav .qn-title { font-family: var(--qn-font); font-size: 11px; font-weight: 500; letter-spacing: .8px; text-transform: uppercase; color: var(--qn-color); opacity: .65; padding: 10px 24px 6px; }
    #pc-quicknav a { display: flex; align-items: center; gap: 12px; margin: 2px 12px; padding: 8px 12px; border-radius: 20px; font-family: var(--qn-font); font-weight: var(--qn-weight); font-size: 14px; line-height: 20px; color: var(--qn-color); text-decoration: none; }
    #pc-quicknav a:hover { background: var(--qn-hover-bg); color: var(--qn-hover-color); }
    #pc-quicknav .qn-icon { font-family: var(--qn-icon-font); font-size: 20px; line-height: 1; width: 20px; flex: none; }
  `;
  document.head.appendChild(style);

  function appBase() {
    const m = location.pathname.match(/^\/console\/u\/\d+\/developers\/\d+\/app\/\d+/);
    return m ? m[0] : null;
  }

  function resolvedBg(el) {
    for (let e = el; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\)/.test(c)) return c;
    }
    return 'rgb(255, 255, 255)';
  }

  // Steal font, colors and icon font from the real nav so we always match the console theme
  function theme(nav, allApps) {
    const ref = getComputedStyle(allApps || nav);
    const [r, g, b] = (resolvedBg(nav).match(/\d+(\.\d+)?/g) || [255, 255, 255]).map(Number);
    const dark = (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
    const iconEl = [...nav.querySelectorAll('*')].find(e =>
      e.children.length === 0 && /^[a-z_]{3,30}$/.test(e.textContent.trim()) &&
      /symbols|icons/i.test(getComputedStyle(e).fontFamily));
    return {
      '--qn-font': ref.fontFamily,
      '--qn-weight': parseInt(ref.fontWeight) >= 500 ? ref.fontWeight : '500',
      '--qn-color': ref.color,
      '--qn-icon-font': iconEl ? getComputedStyle(iconEl).fontFamily : 'inherit',
      '--qn-hover-bg': dark ? 'rgba(138,180,248,.16)' : 'rgba(26,115,232,.09)',
      '--qn-hover-color': dark ? '#8ab4f8' : '#1967d2',
      '--qn-sep': dark ? 'rgba(232,234,237,.25)' : 'rgba(60,64,67,.18)',
      _hasIconFont: !!iconEl,
    };
  }

  function build(base, nav, allApps) {
    const t = theme(nav, allApps);
    const section = document.createElement('div');
    section.id = 'pc-quicknav';
    section.dataset.base = base;
    for (const [k, v] of Object.entries(t)) if (k.startsWith('--')) section.style.setProperty(k, v);
    for (const [groupTitle, links] of GROUPS) {
      const title = document.createElement('div');
      title.className = 'qn-title';
      title.textContent = groupTitle;
      section.appendChild(title);
      for (const [label, path, icon] of links) {
        // Play Console enforces Trusted Types CSP — innerHTML is blocked, build DOM directly
        const a = document.createElement('a');
        a.href = `${base}/${path}`;
        if (t._hasIconFont) {
          const i = document.createElement('span');
          i.className = 'qn-icon';
          i.textContent = icon;
          a.appendChild(i);
        }
        a.appendChild(document.createTextNode(label));
        // Navigate client-side like the native menu (the console router listens to popstate);
        // plain href is kept for cmd/middle-click and copy-link
        a.addEventListener('click', (ev) => {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
          ev.preventDefault();
          history.pushState(null, '', a.href);
          window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        });
        section.appendChild(a);
      }
    }
    return section;
  }

  function sync() {
    const base = appBase();
    let section = document.getElementById('pc-quicknav');
    if (!base) { if (section) section.remove(); return; }

    const nav = document.querySelector('nav');
    if (!nav) return;
    // Anchor on the "All apps" link's direct-child-of-nav ancestor; wait until it exists
    const allApps = nav.querySelector('a[href$="/app-list"]');
    if (!allApps) return;
    let anchor = allApps;
    while (anchor.parentElement && anchor.parentElement !== nav) anchor = anchor.parentElement;

    if (section && section.dataset.base !== base) { section.remove(); section = null; }
    if (!section) section = build(base, nav, allApps);
    if (anchor.nextElementSibling !== section) anchor.after(section);
  }

  // Observe documentElement, not body — the console replaces <body> during SPA navigation
  new MutationObserver(sync).observe(document.documentElement, { childList: true, subtree: true });
  sync();
})();
