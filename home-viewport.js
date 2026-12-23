(() => {
  const root = document.documentElement;
  const mobile = matchMedia('(max-width:768px)');
  const viewport = window.visualViewport;
  let timer = 0;
  let anchor = null;
  let previousHeight = 0;
  let previousWidth = 0;

  function sync() {
    timer = 0;
    if (!mobile.matches) {
      if (previousHeight) {
        root.style.removeProperty('--hb-screen-height');
        previousHeight = 0;
        window.dispatchEvent(new Event('hb:viewportchange'));
      }
      anchor = null;
      return;
    }
    // Zoom and the on-screen keyboard should not resize the presentation.
    if ((viewport && Math.abs(viewport.scale - 1) > 0.02) ||
        document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')) return;
    // Let a chapter transition finish before changing its geometry.
    if (root.classList.contains('hb-page-moving')) {
      anchor = null;
      timer = setTimeout(sync, 100);
      return;
    }
    const height = Math.ceil(viewport?.height || window.innerHeight);
    const width = window.innerWidth;
    if (!height || (height === previousHeight && width === previousWidth)) {
      anchor = null;
      return;
    }
    const restore = anchor;
    anchor = null;
    root.style.setProperty('--hb-screen-height', height + 'px');
    previousHeight = height;
    previousWidth = width;
    window.dispatchEvent(new Event('hb:viewportchange'));
    // Keep a settled scene at its start when earlier scenes change height.
    requestAnimationFrame(() => {
      if (restore?.isConnected && !root.classList.contains('hb-page-moving')) {
        const delta = restore.getBoundingClientRect().top;
        if (Math.abs(delta) > 0.5) window.scrollTo({top:window.scrollY + delta,behavior:'instant'});
      }
    });
  }
  function schedule() {
    if (!timer && !root.classList.contains('hb-page-moving')) {
      anchor = [...document.querySelectorAll('#hbHome > .hb-chapter')]
        .find(section => Math.abs(section.getBoundingClientRect().top) < 3) || null;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {timer = 0;sync();}, 80);
  }
  window.addEventListener('resize', schedule, {passive:true});
  window.addEventListener('pageshow', schedule, {passive:true});
  window.addEventListener('orientationchange', schedule, {passive:true});
  viewport?.addEventListener('resize', schedule, {passive:true});
  mobile.addEventListener('change', schedule);
  sync();
})();
