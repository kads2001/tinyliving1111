/* ==========================================================================
   SIGNATURE ARCHITECTURAL LOGO PRELOADER
   Plays smoothly on landing/reload, instant curtain reveal, zero lockups.
   ========================================================================== */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // Only skip if navigating between inner pages within the same session
  const path = window.location.pathname;
  const isHome = path === '/' || path.endsWith('/index.html') || path.endsWith('\\index.html');
  const seenKey = 'tl_preloader_seen_v1';

  if (!isHome && sessionStorage.getItem(seenKey)) {
    return;
  }

  // Build loader DOM cleanly so we don't bloat HTML pages
  const overlay = document.createElement('div');
  overlay.className = 'tl-preloader';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = [
    '<div class="tl-preloader-inner">',
    '  <svg class="tl-preloader-logo" viewBox="0 0 118 148" fill="none" xmlns="http://www.w3.org/2000/svg">',
    '    <path class="tl-stroke-house" d="M58 130 H12 V48 L55 10 L98 48 V110" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="square" stroke-linejoin="miter"/>',
    '    <path class="tl-stroke-stem" d="M55 10 V88" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="square"/>',
    '    <text class="tl-logo-text" x="64" y="88" fill="#FFFFFF" font-family="Inter, Segoe UI, Helvetica Neue, Arial, sans-serif" font-size="22" font-weight="500" letter-spacing="0.5">iny</text>',
    '    <text class="tl-logo-text tl-text-two" x="64" y="131" fill="#FFFFFF" font-family="Inter, Segoe UI, Helvetica Neue, Arial, sans-serif" font-size="22" font-weight="500" letter-spacing="0.5">iving</text>',
    '  </svg>',
    '  <div class="tl-preloader-caption">',
    '    <span class="tl-preloader-brand">The Glass House</span>',
    '    <span class="tl-preloader-sub">by Tiny Living · Karjat</span>',
    '  </div>',
    '  <div class="tl-preloader-line"></div>',
    '</div>'
  ].join('');

  document.body.classList.add('tl-loading');
  document.body.insertBefore(overlay, document.body.firstChild);

  let dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    sessionStorage.setItem(seenKey, '1');
    overlay.classList.add('is-leaving');
    document.body.classList.remove('tl-loading');
    setTimeout(() => {
      overlay.classList.add('is-done');
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 900);
  }

  // Trigger smooth curtain reveal right after the logo finishes drawing (~1.85s)
  const minTimer = setTimeout(dismiss, 1850);

  // Safety guard so it can never linger on slow assets
  window.addEventListener('load', () => {
    setTimeout(dismiss, 1850);
  }, { once: true });

  // Allow tap/click to skip immediately if a user wants
  overlay.addEventListener('click', () => {
    clearTimeout(minTimer);
    dismiss();
  });
})();
