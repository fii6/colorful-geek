// colorful-geek (astro port) — main client-side behaviors.
// Each page is a full browser navigation, so this script boots once per page
// load. The IIFE guard is defensive in case the script is double-included.

declare global {
  interface Window {
    __terminalMainBooted?: boolean;
    __terminalFancyboxBound?: boolean;
    __terminalCloseSearch?: () => void;
    Fancybox?: {
      bind: (selector: string, options: Record<string, unknown>) => void;
    };
  }
}

(function () {
  if (window.__terminalMainBooted) return;
  window.__terminalMainBooted = true;

  const root = document.documentElement;
  const STORAGE_KEY = 'theme-mode';

  interface PageOptions {
    copyCode: boolean;
    externalLink: boolean;
    langBadge: boolean;
    backTopEnable: boolean;
    backTopThreshold: number;
    fancyboxEnable: boolean;
  }

  const state: {
    tocObserver: IntersectionObserver | null;
    searchModulePromise: Promise<typeof import('./search.js')> | null;
    lastGAt: number;
  } = {
    tocObserver: null,
    searchModulePromise: null,
    lastGAt: 0,
  };

  function currentOptions(): PageOptions {
    const cfg = (document.body ? document.body.dataset : {}) as DOMStringMap;
    return {
      copyCode: cfg.copyCode !== '0',
      externalLink: cfg.externalLink === '1',
      langBadge: cfg.langBadge !== '0',
      backTopEnable: cfg.backTopEnable !== '0',
      backTopThreshold: parseInt(cfg.backTopThreshold || '320', 10) || 320,
      fancyboxEnable: cfg.fancyboxEnable === '1',
    };
  }

  function setTheme(mode: 'light' | 'dark', source?: Element | null, event?: MouseEvent): void {
    const commitTheme = function () {
      root.setAttribute('data-theme', mode);
      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch (e) {}
      document.dispatchEvent(new CustomEvent('theme-change', { detail: { theme: mode } }));
    };

    const canTransition = typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canTransition || !source || typeof source.getBoundingClientRect !== 'function') {
      commitTheme();
      return;
    }

    const rect = source.getBoundingClientRect();
    const x = event && Number.isFinite(event.clientX) ? event.clientX : rect.left + rect.width / 2;
    const y = event && Number.isFinite(event.clientY) ? event.clientY : rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    root.style.setProperty('--theme-x', x + 'px');
    root.style.setProperty('--theme-y', y + 'px');
    root.style.setProperty('--theme-radius', endRadius + 'px');
    root.dataset.themeAnim = mode === 'dark' ? 'to-dark' : 'to-light';

    const transition = document.startViewTransition!(commitTheme);
    transition.finished.finally(function () {
      delete root.dataset.themeAnim;
    }).catch(function () {});
  }

  function updateProgress(): void {
    const progress = document.querySelector<HTMLElement>('#reading-progress .reading-progress-bar');
    if (!progress) return;
    const h = document.documentElement;
    const total = h.scrollHeight - h.clientHeight;
    const pct = total > 0 ? (h.scrollTop / total) * 100 : 0;
    progress.style.width = Math.min(100, Math.max(0, pct)) + '%';
  }

  function updateBackTop(): void {
    const backTop = document.getElementById('back-to-top');
    const opts = currentOptions();
    if (!backTop || !opts.backTopEnable) return;
    const visible = window.scrollY > opts.backTopThreshold;
    backTop.classList.toggle('is-visible', visible);
    // Remove from focus / a11y tree when offscreen.
    if (visible) backTop.removeAttribute('tabindex');
    else backTop.setAttribute('tabindex', '-1');
  }

  function copyCode(target: HTMLElement): void {
    const pre = target.closest('pre');
    const codeEle = pre && pre.querySelector('code');
    if (!codeEle) return;
    const codeLines = Array.from(codeEle.querySelectorAll<HTMLElement>('.code:not(summary *)'));
    const text = (codeLines.length
      ? codeLines.map((el) => (el.textContent === '\n' ? '' : el.textContent || '')).join('\n')
      : (codeEle as HTMLElement).innerText).replace(/\n$/, '');
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;
    navigator.clipboard.writeText(text).then(function () {
      const prev = target.getAttribute('data-timeout-id');
      if (prev) clearTimeout(parseInt(prev, 10));
      target.classList.add('success');
      const tid = window.setTimeout(function () {
        target.classList.remove('success');
      }, 1200);
      target.setAttribute('data-timeout-id', String(tid));
    }).catch(function () {});
  }

  async function ensureSearchModule(): Promise<typeof import('./search.js')> {
    if (!state.searchModulePromise) {
      state.searchModulePromise = import('./search.js');
    }
    const mod = await state.searchModulePromise;
    if (mod && typeof mod.initSearch === 'function') mod.initSearch();
    return mod;
  }

  function openSearch(): Promise<typeof import('./search.js')> | undefined {
    const searchOverlay = document.getElementById('search-overlay');
    const searchInput = document.getElementById('search-input') as HTMLInputElement | null;
    if (!searchOverlay) return;
    searchOverlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    const ready = ensureSearchModule();
    setTimeout(function () { searchInput && searchInput.focus(); }, 30);
    return ready;
  }

  function preloadSearchWhenIdle(): void {
    if (!document.getElementById('search-overlay')) return;
    const preload = function () {
      ensureSearchModule().catch(function () {});
    };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(preload, { timeout: 3000 });
    } else {
      setTimeout(preload, 2500);
    }
  }

  function closeSearch(): void {
    const searchOverlay = document.getElementById('search-overlay');
    if (!searchOverlay) return;
    searchOverlay.hidden = true;
    document.documentElement.style.overflow = '';
  }

  function setupExternalLinks(): void {
    const opts = currentOptions();
    if (!opts.externalLink) return;
    const host = location.host;
    document.querySelectorAll<HTMLAnchorElement>('.post-body a[href]').forEach(function (a) {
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

  function setupFancybox(): void {
    const opts = currentOptions();
    // Always set lazy-load attrs on post images — cheap and helpful.
    document.querySelectorAll<HTMLImageElement>('.post-body img').forEach(function (img) {
      if (!img.hasAttribute('loading')) img.loading = 'lazy';
      if (!img.hasAttribute('decoding')) img.decoding = 'async';
    });

    // Only wrap images in fancybox anchors when the feature is enabled.
    if (!opts.fancyboxEnable) return;

    document.querySelectorAll<HTMLImageElement>('.post-body img').forEach(function (img) {
      if (img.closest('a')) return;
      const src = img.getAttribute('src');
      if (!src) return;
      const a = document.createElement('a');
      a.href = src;
      a.setAttribute('data-fancybox', 'post-gallery');
      if (img.alt) a.setAttribute('data-caption', img.alt);
      img.parentNode?.insertBefore(a, img);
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

  function setupToc(): void {
    if (state.tocObserver) {
      state.tocObserver.disconnect();
      state.tocObserver = null;
    }
    const tocLinks = document.querySelectorAll<HTMLAnchorElement>('.post-toc .toc-link');
    if (!tocLinks.length || !('IntersectionObserver' in window)) return;

    const headingMap = new Map<Element, HTMLAnchorElement>();
    tocLinks.forEach(function (link) {
      const id = decodeURIComponent((link.getAttribute('href') || '').slice(1));
      const heading = document.getElementById(id);
      if (heading) headingMap.set(heading, link);
    });

    const visible = new Set<Element>();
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

    headingMap.forEach(function (_, heading) { state.tocObserver!.observe(heading); });
  }

  function setupSearchFromQuery(): void {
    const searchOverlay = document.getElementById('search-overlay');
    const searchInput = document.getElementById('search-input') as HTMLInputElement | null;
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

  function initPage(): void {
    setupExternalLinks();
    setupFancybox();
    setupToc();
    setupSearchFromQuery();
    preloadSearchWhenIdle();
    updateProgress();
    updateBackTop();
  }

  document.addEventListener('click', function (e) {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const themeBtn = target.closest<HTMLElement>('.js-toggle-theme');
    if (themeBtn) {
      const cur = root.getAttribute('data-theme') || 'dark';
      setTheme(cur === 'dark' ? 'light' : 'dark', themeBtn, e);
      try { themeBtn.blur(); } catch (err) {}
      return;
    }

    const copyBtn = target.closest<HTMLElement>('.copy-btn');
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
    const target = e.target as (HTMLElement | null);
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
      const focusable = searchOverlay!.querySelectorAll<HTMLElement>(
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

    const hotkey = (document.body && document.body.dataset.searchHotkey) || '/';
    if (e.key === hotkey && searchOverlay) {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'g') {
      const now = Date.now();
      if (now - state.lastGAt < 700) {
        state.lastGAt = 0;
        window.location.href = '/';
      } else {
        state.lastGAt = now;
      }
    }
  });

  let scrollTicking = false;
  document.addEventListener('scroll', function () {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      updateProgress();
      updateBackTop();
      scrollTicking = false;
    });
  }, { passive: true });

  window.__terminalCloseSearch = closeSearch;
  initPage();
})();

export {};
