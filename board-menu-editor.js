import { isMenuDivider } from './board-categories.js?v=menu-drag';

// Keep edits local until the administrator explicitly saves the complete menu.
export function createBoardMenuEditor({ getItems, getScope, save }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'board-menu-editor';
  dialog.setAttribute('aria-labelledby', 'board-menu-editor-title');
  dialog.innerHTML = `
    <header class="bme-header"><div><h2 id="board-menu-editor-title">게시판 메뉴 편집</h2><p>이름과 순서를 바꾼 뒤 한 번에 저장하세요.</p></div><button type="button" data-close aria-label="메뉴 편집 닫기">✕</button></header>
    <div class="bme-layout">
      <aside class="bme-preview"><h3>메뉴 미리보기</h3><p>저장 후 이렇게 보여요</p><nav aria-label="편집 중인 메뉴 미리보기"></nav></aside>
      <section class="bme-content" aria-label="메뉴 수정">
        <form class="bme-add"><label for="bme-new-name">새 메뉴 추가</label><div><input id="bme-new-name" maxlength="24" placeholder="메뉴 이름을 입력하세요" required><button type="submit">추가</button></div></form>
        <div class="bme-list-heading"><h3>메뉴 이름 · 순서</h3><button type="button" data-divider>＋ 구분선</button></div>
        <p class="bme-tip">이름은 바로 입력하고, ↑ ↓ 버튼으로 순서를 바꿔보세요.</p>
        <ol class="bme-list"></ol>
        <details class="bme-hidden"><summary>숨긴 메뉴 <span></span></summary><ul></ul></details>
      </section>
    </div>
    <footer class="bme-footer"><p role="status" aria-live="polite"></p><div><button type="button" data-close>취소</button><button type="button" data-save>변경사항 저장</button></div></footer>`;
  document.body.append(dialog);
  let draft = [], original = [], scope, busy = false;
  const status = dialog.querySelector('[role="status"]');
  const list = dialog.querySelector('.bme-list');
  const hiddenList = dialog.querySelector('.bme-hidden ul');
  const preview = dialog.querySelector('.bme-preview nav');
  const clone = items => items.map(item => ({ ...item }));
  const dirty = () => JSON.stringify(draft) !== JSON.stringify(original);
  const visible = () => draft.filter(item => !item.archived);
  function button(text, label, action, className = '') {
    const node = document.createElement('button');
    node.type = 'button'; node.textContent = text; node.className = className;
    node.setAttribute('aria-label', label); node.addEventListener('click', action);
    return node;
  }
  function updatePreview() {
    preview.replaceChildren();
    visible().forEach(item => {
      const node = document.createElement(isMenuDivider(item) ? 'hr' : 'span');
      if (!isMenuDivider(item)) node.textContent = item.label || '메뉴 이름';
      preview.append(node);
    });
    status.textContent = dirty() ? '아직 저장하지 않은 변경사항이 있어요.' : '변경할 메뉴를 선택해 주세요.';
    dialog.querySelector('[data-save]').disabled = !dirty();
  }
  function move(id, offset) {
    const shown = visible(), index = shown.findIndex(item => item.id === id);
    const target = shown[index + offset];
    if (!target) return;
    const from = draft.findIndex(item => item.id === id), to = draft.indexOf(target);
    [draft[from], draft[to]] = [draft[to], draft[from]];
    render();
    list.querySelector(`[data-menu-id="${id}"] [data-move="${offset}"]`)?.focus();
  }
  function render() {
    list.replaceChildren(); hiddenList.replaceChildren();
    const shown = visible();
    shown.forEach((item, index) => {
      const row = document.createElement('li'); row.dataset.menuId = item.id;
      const number = document.createElement('span'); number.className = 'bme-number'; number.textContent = String(index + 1).padStart(2, '0');
      row.append(number);
      if (isMenuDivider(item)) {
        row.classList.add('bme-divider-row');
        const line = document.createElement('span'); line.className = 'bme-divider-line'; line.textContent = '구분선'; row.append(line);
      } else {
        const input = document.createElement('input'); input.value = item.label; input.maxLength = 24;
        input.setAttribute('aria-label', item.label + ' 메뉴 이름');
        input.addEventListener('input', () => { item.label = input.value; updatePreview(); });
        row.append(input);
      }
      const actions = document.createElement('div'); actions.className = 'bme-row-actions';
      [-1, 1].forEach(offset => {
        const arrow = button(offset < 0 ? '↑' : '↓', item.label + (offset < 0 ? ' 위로 이동' : ' 아래로 이동'), () => move(item.id, offset));
        arrow.dataset.move = offset;
        arrow.disabled = index + offset < 0 || index + offset >= shown.length;
        actions.append(arrow);
      });
      actions.append(button(isMenuDivider(item) ? '삭제' : '숨기기', item.label + (isMenuDivider(item) ? ' 삭제' : ' 숨기기'), () => {
        if (isMenuDivider(item)) draft = draft.filter(entry => entry !== item);
        else item.archived = true;
        render();
      }, 'bme-hide'));
      row.append(actions); list.append(row);
    });
    draft.filter(item => item.archived).forEach(item => {
      const row = document.createElement('li');
      const label = document.createElement('span'); label.textContent = item.label;
      row.append(label, button('다시 표시', item.label + ' 다시 표시', () => { item.archived = false; render(); }));
      hiddenList.append(row);
    });
    dialog.querySelector('.bme-hidden').hidden = !hiddenList.children.length;
    dialog.querySelector('.bme-hidden summary span').textContent = `(${hiddenList.children.length})`;
    updatePreview();
  }
  function close() {
    if (busy) return;
    if (dirty() && !confirm('저장하지 않은 변경사항을 취소할까요?')) return;
    dialog.close();
  }
  dialog.querySelectorAll('[data-close]').forEach(node => node.addEventListener('click', close));
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.querySelector('.bme-add').addEventListener('submit', event => {
    event.preventDefault();
    const input = dialog.querySelector('#bme-new-name'), label = input.value.trim().replace(/\s+/g, ' ');
    if (!label) return;
    if (visible().some(item => !isMenuDivider(item) && item.label.trim() === label)) { status.textContent = '같은 이름의 메뉴가 있어요.'; input.focus(); return; }
    const archived = draft.find(item => item.archived && !isMenuDivider(item) && item.label === label);
    if (archived) archived.archived = false;
    else {
      if (draft.length >= 100) { status.textContent = '메뉴와 구분선은 최대 100개까지 만들 수 있어요.'; return; }
      draft.push({ id: 'custom_' + crypto.randomUUID(), label, archived: false });
    }
    input.value = ''; render(); input.focus();
  });
  dialog.querySelector('[data-divider]').addEventListener('click', () => {
    if (draft.length >= 100) { status.textContent = '메뉴와 구분선은 최대 100개까지 만들 수 있어요.'; return; }
    draft.push({ id: 'divider_' + crypto.randomUUID(), kind: 'divider', label: '구분선' }); render();
    list.lastElementChild?.scrollIntoView({ block: 'nearest' });
  });
  dialog.querySelector('[data-save]').addEventListener('click', async () => {
    if (busy || !dirty()) return;
    const labels = new Set();
    for (const item of draft.filter(item => !isMenuDivider(item))) {
      item.label = item.label.trim().replace(/\s+/g, ' ');
      if (!item.label) { status.textContent = '비어 있는 메뉴 이름을 입력해 주세요.'; return; }
      if (!item.archived && labels.has(item.label)) { status.textContent = '겹치는 메뉴 이름을 다르게 바꿔 주세요.'; return; }
      if (!item.archived) labels.add(item.label);
    }
    busy = true; dialog.setAttribute('aria-busy', 'true');
    const controls = [...dialog.querySelectorAll('input,button')];
    controls.forEach(node => { node.disabled = true; }); status.textContent = '메뉴를 저장하고 있어요…';
    try {
      await save(scope, clone(draft), clone(original));
      original = clone(draft); dialog.close();
    } catch (error) {
      status.textContent = error.code ? '메뉴를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' : error.message;
    } finally {
      busy = false; dialog.removeAttribute('aria-busy');
      controls.forEach(node => { node.disabled = false; });
    }
  });
  return {
    open() { scope = getScope(); original = clone(getItems()); draft = clone(original); render(); dialog.showModal(); },
    close() { if (dialog.open && !busy) dialog.close(); }
  };
}
