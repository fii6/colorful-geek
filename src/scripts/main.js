// colorful-geek (astro port) — main client-side behaviors.
// Page-specific DOM is replaced by Astro's ClientRouter, so global listeners
// are installed once and per-page setup runs after every astro:page-load.

(function () {
  if (window.__terminalMainBooted) return;
  window.__terminalMainBooted = true;

  const root = document.documentElement;
  const STORAGE_KEY = 'theme-mode';
  const state = {
    tocObserver: null,
    prefetchObserver: null,
    searchModulePromise: null,
    lastGAt: 0,
  };

  function currentOptions() {
    const cfg = document.body ? document.body.dataset : {};
    return {
      copyCode: cfg.copyCode !== '0',
      externalLink: cfg.externalLink === '1',
      langBadge: cfg.langBadge !== '0',
      backTopEnable: cfg.backTopEnable !== '0',
      backTopThreshold: parseInt(cfg.backTopThreshold || '320', 10) || 320,
    };
  }

  function setTheme(mode) {
    root.setAttribute('data-theme', mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (e) {}
  }

  function savedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) || root.getAttribute('data-theme') || 'dark';
    } catch (e) {
      return root.getAttribute('data-theme') || 'dark';
    }
  }

  function updateProgress() {
    const progress = document.querySelector('#reading-progress .reading-progress-bar');
    if (!progress) return;
    const h = document.documentElement;
    const total = h.scrollHeight - h.clientHeight;
    const pct = total > 0 ? (h.scrollTop / total) * 100 : 0;
    progress.style.width = Math.min(100, Math.max(0, pct)) + '%';
  }

  function updateBackTop() {
    const backTop = document.getElementById('back-to-top');
    const opts = currentOptions();
    if (!backTop || !opts.backTopEnable) return;
    if (window.scrollY > opts.backTopThreshold) backTop.classList.add('is-visible');
    else backTop.classList.remove('is-visible');
  }

  function copyCode(target) {
    const pre = target.closest('pre');
    const codeEle = pre && pre.querySelector('code');
    if (!codeEle) return;
    const codeLines = Array.from(codeEle.querySelectorAll('.code:not(summary *)'));
    const text = (codeLines.length
      ? codeLines.map((el) => (el.textContent === '\n' ? '' : el.textContent)).join('\n')
      : codeEle.innerText).replace(/\n$/, '');
    const writePromise = (navigator.clipboard && navigator.clipboard.writeText)
      ? navigator.clipboard.writeText(text)
      : new Promise(function (resolve) {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          document.body.removeChild(ta);
          resolve();
        });
    writePromise.finally(function () {
      const prev = target.getAttribute('data-timeout-id');
      if (prev) clearTimeout(parseInt(prev, 10));
      target.classList.add('success');
      const tid = setTimeout(function () {
        target.classList.remove('success');
      }, 1200);
      target.setAttribute('data-timeout-id', String(tid));
    });
  }

  function ensureSearchModule() {
    if (!state.searchModulePromise) {
      state.searchModulePromise = import('./search.js');
    }
    return state.searchModulePromise.then(function (mod) {
      if (mod && typeof mod.initSearch === 'function') mod.initSearch();
      return mod;
    });
  }

  function openSearch() {
    const searchOverlay = document.getElementById('search-overlay');
    const searchInput = document.getElementById('search-input');
    if (!searchOverlay) return;
    searchOverlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    const ready = ensureSearchModule();
    setTimeout(function () { searchInput && searchInput.focus(); }, 30);
    return ready;
  }

  function closeSearch() {
    const searchOverlay = document.getElementById('search-overlay');
    if (!searchOverlay) return;
    searchOverlay.hidden = true;
    document.documentElement.style.overflow = '';
  }

  function setupExternalLinks() {
    const opts = currentOptions();
    if (!opts.externalLink) return;
    const host = location.host;
    document.querySelectorAll('.post-body a[href]').forEach(function (a) {
      const href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;
      try {
        const url = new URL(href, location.href);
        if (url.host && url.host !== host) {
          a.target = '_blank';
          const rel = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
          if (rel.indexOf('noopener') === -1) rel.push('noopener');
          if (rel.indexOf('noreferrer') === -1) rel.push('noreferrer');
          a.setAttribute('rel', rel.join(' '));
        }
      } catch (e) {}
    });
  }

  function setupFancybox() {
    document.querySelectorAll('.post-body img').forEach(function (img) {
      if (!img.hasAttribute('loading')) img.loading = 'lazy';
      if (!img.hasAttribute('decoding')) img.decoding = 'async';

      if (img.closest('a')) return;
      const src = img.getAttribute('src');
      if (!src) return;
      const a = document.createElement('a');
      a.href = src;
      a.setAttribute('data-fancybox', 'post-gallery');
      if (img.alt) a.setAttribute('data-caption', img.alt);
      img.parentNode.insertBefore(a, img);
      a.appendChild(img);
    });

    if (typeof window.Fancybox === 'undefined') return;
    if (window.__terminalFancyboxBound) return;
    window.__terminalFancyboxBound = true;
    window.Fancybox.bind('[data-fancybox]', {
      Hash: false,
      animated: true,
      showClass: 'fancybox-fadeIn',
      hideClass: 'fancybox-fadeOut',
    });
  }

  function setupToc() {
    if (state.tocObserver) {
      state.tocObserver.disconnect();
      state.tocObserver = null;
    }
    const tocLinks = document.querySelectorAll('.post-toc .toc-link');
    if (!tocLinks.length || !('IntersectionObserver' in window)) return;

    const headingMap = new Map();
    tocLinks.forEach(function (link) {
      const id = decodeURIComponent((link.getAttribute('href') || '').slice(1));
      const heading = document.getElementById(id);
      if (heading) headingMap.set(heading, link);
    });

    const visible = new Set();
    state.tocObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      tocLinks.forEach((l) => l.classList.remove('is-active'));
      if (visible.size) {
        const first = Array.from(visible).sort(function (a, b) {
          return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
        })[0];
        const link = headingMap.get(first);
        if (link) link.classList.add('is-active');
      }
    }, { rootMargin: '-80px 0px -70% 0px' });

    headingMap.forEach(function (_, heading) { state.tocObserver.observe(heading); });
  }

  function setupPostCardGlow() {
    document.querySelectorAll('.post-card').forEach(function (card) {
      if (card.dataset.cursorGlowBound === '1') return;
      card.dataset.cursorGlowBound = '1';
      card.addEventListener('pointermove', function (e) {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', x + '%');
        card.style.setProperty('--my', y + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
    });
  }

  function setupPrefetchViewport() {
    if (state.prefetchObserver) {
      state.prefetchObserver.disconnect();
      state.prefetchObserver = null;
    }
    if (!('IntersectionObserver' in window) || !supportsPrefetch()) return;
    const selector = [
      '.post-list a[href]',
      '.timeline a[href]',
      '.related-list a[href]',
      '.pagination a[href]',
      '.archive-list a[href]',
      '.fm-list a[href]',
      '.folder-grid a[href]',
      '.tag-cloud a[href]',
      '.tag-label-grid a[href]',
      '.widget-list a[href]',
      '.post-nav a[href]',
    ].join(',');
    state.prefetchObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const a = entry.target;
        state.prefetchObserver.unobserve(a);
        prefetch(a.getAttribute('href'));
      });
    }, { rootMargin: '200px' });
    document.querySelectorAll(selector).forEach(function (a) {
      if (shouldPrefetch(a.getAttribute('href'))) state.prefetchObserver.observe(a);
    });
  }

  const prefetched = new Set();

  function connectionAllowsPrefetch() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) return true;
    if (conn.saveData) return false;
    return ['slow-2g', '2g'].indexOf(conn.effectiveType) === -1;
  }

  function supportsPrefetch() {
    if (!connectionAllowsPrefetch()) return false;
    const link = document.createElement('link');
    const rels = link.relList;
    return !!(rels && rels.supports && rels.supports('prefetch'));
  }

  function shouldPrefetch(href) {
    if (!href) return false;
    let url;
    try { url = new URL(href, location.href); }
    catch (e) { return false; }
    if (url.origin !== location.origin) return false;
    if (url.hash && url.pathname === location.pathname) return false;
    if (url.href === location.href) return false;
    if (prefetched.has(url.href)) return false;
    return true;
  }

  function prefetch(href) {
    if (!shouldPrefetch(href)) return;
    let url;
    try { url = new URL(href, location.href); }
    catch (e) { return; }
    prefetched.add(url.href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url.href;
    link.as = 'document';
    document.head.appendChild(link);
  }

  function setupSearchFromQuery() {
    const searchOverlay = document.getElementById('search-overlay');
    const searchInput = document.getElementById('search-input');
    if (!searchOverlay || !searchInput) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('q');
      if (!q || searchInput.dataset.queryOpenedFor === q) return;
      searchInput.dataset.queryOpenedFor = q;
      searchInput.value = q;
      const ready = openSearch();
      Promise.resolve(ready).then(function () {
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
    } catch (e) {}
  }

  function initPage() {
    setupExternalLinks();
    setupFancybox();
    setupToc();
    setupPostCardGlow();
    setupPrefetchViewport();
    setupSearchFromQuery();
    updateProgress();
    updateBackTop();
  }

  document.addEventListener('click', function (e) {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const themeBtn = target.closest('.js-toggle-theme');
    if (themeBtn) {
      const cur = root.getAttribute('data-theme') || 'dark';
      setTheme(cur === 'dark' ? 'light' : 'dark');
      themeBtn.classList.remove('is-switching');
      void themeBtn.offsetWidth;
      themeBtn.classList.add('is-switching');
      setTimeout(function () { themeBtn.classList.remove('is-switching'); }, 600);
      try { themeBtn.blur(); } catch (err) {}
      return;
    }

    const copyBtn = target.closest('.copy-btn');
    if (copyBtn && currentOptions().copyCode) {
      copyCode(copyBtn);
      return;
    }

    if (target.closest('.js-open-search')) {
      openSearch();
      return;
    }

    if (target.closest('.js-close-search')) {
      closeSearch();
      return;
    }

    const searchOverlay = document.getElementById('search-overlay');
    if (searchOverlay && target === searchOverlay) {
      closeSearch();
      return;
    }

    if (target.closest('#back-to-top') && currentOptions().backTopEnable) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.addEventListener('keydown', function (e) {
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    const editing = tag === 'input' || tag === 'textarea' || (target && target.isContentEditable);
    const searchOverlay = document.getElementById('search-overlay');

    if (e.key === 'Escape' && searchOverlay && !searchOverlay.hidden) {
      closeSearch();
      return;
    }
    if (editing) return;

    if (e.key === '/' && searchOverlay) {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'g') {
      const now = Date.now();
      if (now - state.lastGAt < 700) {
        state.lastGAt = 0;
        window.location.href = (window.SITE_ROOT || '/');
      } else {
        state.lastGAt = now;
      }
    }
  });

  function handlePrefetchIntent(e) {
    if (!supportsPrefetch()) return;
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a) return;
    prefetch(a.getAttribute('href'));
  }

  document.addEventListener('pointerover', handlePrefetchIntent, { passive: true, capture: true });
  document.addEventListener('touchstart', handlePrefetchIntent, { passive: true, capture: true });
  document.addEventListener('focusin', handlePrefetchIntent, { passive: true, capture: true });
  document.addEventListener('scroll', function () {
    updateProgress();
    updateBackTop();
  }, { passive: true });
  document.addEventListener('astro:before-swap', function (e) {
    if (e.newDocument) {
      e.newDocument.documentElement.setAttribute('data-theme', savedTheme());
    }
  });
  document.addEventListener('astro:before-preparation', closeSearch);
  document.addEventListener('astro:page-load', initPage);
  window.addEventListener('load', setupFancybox);

  window.__terminalCloseSearch = closeSearch;
  initPage();
})();
