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
      fancyboxEnable: cfg.fancyboxEnable === '1',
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
    const visible = window.scrollY > opts.backTopThreshold;
    backTop.classList.toggle('is-visible', visible);
    // Remove from focus / a11y tree when offscreen.
    if (visible) backTop.removeAttribute('tabindex');
    else backTop.setAttribute('tabindex', '-1');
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
    const opts = currentOptions();
    // Always set lazy-load attrs on post images — cheap and helpful.
    document.querySelectorAll('.post-body img').forEach(function (img) {
      if (!img.hasAttribute('loading')) img.loading = 'lazy';
      if (!img.hasAttribute('decoding')) img.decoding = 'async';
    });

    // Only wrap images in fancybox anchors when the feature is enabled.
    if (!opts.fancyboxEnable) return;

    document.querySelectorAll('.post-body img').forEach(function (img) {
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

  function setupNavActive() {
    const nav = document.querySelector('.terminal-nav');
    if (!nav) return;
    const path = location.pathname.replace(/\/+$/, '/') || '/';
    nav.querySelectorAll('li').forEach(function (li) {
      const a = li.querySelector('a');
      if (!a) return;
      const href = a.getAttribute('href') || '/';
      const p = href === '/' ? '/' : (href.endsWith('/') ? href : href + '/');
      const active = p === '/' ? path === '/' : (path === p || path.startsWith(p));
      li.classList.toggle('is-active', active);
    });
  }

  function initPage() {
    setupExternalLinks();
    setupFancybox();
    setupToc();
    setupPostCardGlow();
    setupSearchFromQuery();
    setupNavActive();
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
    const searchOpen = searchOverlay && !searchOverlay.hidden;

    if (e.key === 'Escape' && searchOpen) {
      closeSearch();
      return;
    }

    // Focus trap inside the search modal
    if (searchOpen && e.key === 'Tab') {
      const focusable = searchOverlay.querySelectorAll(
        'input, button, a[href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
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

  document.addEventListener('scroll', function () {
    updateProgress();
    updateBackTop();
  }, { passive: true });
  document.addEventListener('astro:before-swap', function (e) {
    if (e.newDocument) {
      e.newDocument.documentElement.setAttribute('data-theme', savedTheme());
    }
  });
  document.addEventListener('astro:before-preparation', function () {
    closeSearch();
    // fuwari swup-style fade: arm the transition, then on the next frame push
    // the .transition-swup-fade target to its faded state.
    const html = document.documentElement;
    html.classList.add('is-changing');
    requestAnimationFrame(function () {
      html.classList.add('is-animating');
    });
  });
  document.addEventListener('astro:after-swap', function () {
    // New DOM is in place but the html class is still .is-animating, so the
    // .transition-swup-fade target starts faded. Remove on the next frame
    // to fade it back in.
    requestAnimationFrame(function () {
      document.documentElement.classList.remove('is-animating');
    });
  });
  document.addEventListener('astro:page-load', function () {
    document.documentElement.classList.remove('is-changing');
    initPage();
  });

  window.__terminalCloseSearch = closeSearch;
  initPage();
})();
