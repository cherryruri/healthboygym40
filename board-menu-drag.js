export function enableMenuDragging(list, onMove, options = {}) {
  let drag = null;

  function clearMarkers() {
    list.querySelectorAll('.drop-before,.drop-after,.drop-inside').forEach(row => row.classList.remove('drop-before', 'drop-after', 'drop-inside'));
  }

  function updateTarget() {
    clearMarkers();
    drag.target = null;
    const bounds = list.getBoundingClientRect();
    if (drag.x < bounds.left - 40 || drag.x > bounds.right + 40) return;
    const rows = [...list.children].filter(row => row !== drag.row && row.dataset.menuId);
    const target = rows.find(row => row.getBoundingClientRect().bottom > drag.y) || rows.at(-1);
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const before = drag.y < rect.top + rect.height / 2;
    const dx = drag.x - drag.startX;
    const placement = dx > 20 && options.canNest?.(drag.row.dataset.menuId,target.dataset.menuId) ? 'inside' : dx < -20 ? 'outside' : '';
    target.classList.add(placement === 'inside' ? 'drop-inside' : before ? 'drop-before' : 'drop-after');
    drag.target = {id: target.dataset.menuId, before, placement};
  }

  function animateScroll() {
    if (!drag?.started) return;
    const pane = drag.scrollPane;
    const bounds = pane === document.scrollingElement ? {top: 0, bottom: innerHeight} : pane.getBoundingClientRect();
    const delta = drag.y < bounds.top + 40 ? -10 : drag.y > bounds.bottom - 40 ? 10 : 0;
    if (delta) {
      pane.scrollTop += delta;
      updateTarget();
    }
    drag.frame = requestAnimationFrame(animateScroll);
  }

  function finish(cancelled = false) {
    if (!drag) return;
    const previous = drag;
    drag = null;
    cancelAnimationFrame(previous.frame);
    previous.preview?.remove();
    previous.row.classList.remove('is-dragging');
    clearMarkers();
    if (previous.handle.hasPointerCapture(previous.pointerId)) previous.handle.releasePointerCapture(previous.pointerId);
    if (!cancelled && previous.started && previous.target) {
      onMove(previous.row.dataset.menuId, previous.target.id, previous.target.before, previous.target.placement);
    }
  }

  list.addEventListener('pointerdown', event => {
    const handle = event.target.closest('.board-menu-drag-handle');
    if (!handle || handle.disabled || !event.isPrimary || event.button !== 0) return;
    finish(true);
    const row = handle.closest('[data-menu-id]');
    let scrollPane = list.parentElement;
    while (scrollPane && !(scrollPane.scrollHeight > scrollPane.clientHeight && /auto|scroll/.test(getComputedStyle(scrollPane).overflowY))) {
      scrollPane = scrollPane.parentElement;
    }
    drag = {handle, row, pointerId: event.pointerId, startY: event.clientY, startX: event.clientX,
      x: event.clientX, y: event.clientY, scrollPane: scrollPane || document.scrollingElement};
    handle.setPointerCapture(event.pointerId);
  });

  list.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!drag.started && Math.hypot(drag.y - drag.startY,drag.x - drag.startX) < 5) return;
    if (!drag.started) {
      drag.started = true;
      drag.row.classList.add('is-dragging');
      drag.preview = document.createElement('div');
      drag.preview.className = 'board-menu-drag-preview';
      drag.preview.textContent = '⠿ ' + (drag.row.querySelector('input')?.value || '구분선');
      document.body.append(drag.preview);
      drag.frame = requestAnimationFrame(animateScroll);
    }
    event.preventDefault();
    drag.preview.style.left = Math.max(8, Math.min(innerWidth - 180, drag.x + 12)) + 'px';
    drag.preview.style.top = Math.max(8, Math.min(innerHeight - 48, drag.y - 20)) + 'px';
    updateTarget();
  });
  list.addEventListener('pointerup', event => {
    if (drag?.pointerId === event.pointerId) finish();
  });
  list.addEventListener('pointercancel', () => finish(true));
  list.addEventListener('lostpointercapture', () => finish(true));
  list.addEventListener('keydown', event => {
    if (event.key === 'Escape') finish(true);
  });
}
