import {isMenuDivider} from './board-categories.js?v=inline-drag2';
import {arrangeMenu,moveMenu} from './board-menu-tree.js?v=inline-drag2';
import {enableMenuDragging} from './board-menu-drag.js?v=inline-drag2';

export function createBoardMenuEditor({getItems,getScope,save,getBar,onClose}) {
  let draft=[], original=[], scope='', host, busy=false, active=false;
  const clone=items=>items.map(item=>({...item}));
  const editor=document.createElement('section'); editor.className='board-inline-editor';
  editor.setAttribute('aria-label','게시판 메뉴 바로 편집');
  const tip=document.createElement('p'); tip.textContent='이름은 바로 수정 · ⠿를 끌어 이동';
  const list=document.createElement('div'); list.className='bmi-list';
  const status=document.createElement('p'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
  const tools=document.createElement('div'); tools.className='bmi-tools';
  function button(text,action,label=text) {const b=document.createElement('button'); b.type='button'; b.textContent=text;b.setAttribute('aria-label',label);b.onclick=action;return b;}
  const add=button('+ 큰 메뉴',()=>addItem(''));

  const saveButton=button('저장',async()=>{
    if(busy)return;
    for(const item of draft) {item.label=item.label.trim().replace(/\s+/g,' ');if(!item.label){status.textContent='메뉴 이름을 입력해 주세요.';return;}}
    const labels=new Set();
    for(const item of draft.filter(item=>!item.archived&&!isMenuDivider(item))) {const key=(item.parentId||'')+'|'+item.label;if(labels.has(key)){status.textContent='같은 단계의 메뉴 이름이 겹쳐요.';return;}labels.add(key);}
    busy=true;editor.setAttribute('aria-busy','true');editor.inert=true;status.textContent='저장 중…';
    try {await save(scope,clone(arrangeMenu(draft)),clone(original));active=false;editor.remove();if(host){host.hidden=false;host.style.removeProperty("display");}onClose();}
    catch(error){status.textContent=error.message||'저장하지 못했어요. 다시 시도해 주세요.';}
    finally{busy=false;editor.removeAttribute('aria-busy');editor.inert=false;}
  });
  const cancel=button('취소',()=>{if(busy)return;if(JSON.stringify(draft)!==JSON.stringify(original)&&!confirm('저장하지 않은 변경사항을 취소할까요?'))return;close();onClose();});
  tools.append(add,saveButton,cancel);editor.append(tip,list,tools,status);
  function addItem(parentId) {
    if(draft.length>=100){status.textContent='메뉴는 최대 100개까지 만들 수 있어요.';return;}
    const item={id:'custom_'+crypto.randomUUID(),label:'새 메뉴',archived:false};if(parentId)item.parentId=parentId;draft.push(item);render();
    const input=[...list.querySelectorAll('input')].find(e=>e.dataset.id===item.id);input?.focus();input?.select();
  }
  function insertDivider(index,parentId='') {
    if(draft.length>=100){status.textContent='메뉴와 구분선은 최대 100개까지 만들 수 있어요.';return;}
    const item={id:'divider_'+crypto.randomUUID(),label:'구분선',kind:'divider'};
    if(parentId)item.parentId=parentId;
    draft.splice(index,0,item);render();
  }
  function gap(index,parentId='') {
    const b=button('+ 구분선',()=>insertDivider(index,parentId),'이 위치에 구분선 넣기');b.className='bmi-insert-divider';return b;
  }
  function render() {
    draft=arrangeMenu(draft);list.replaceChildren();list.append(gap(0));
    draft.forEach((item,index)=>{
      const row=document.createElement('div');row.className='bmi-row'+(item.parentId?' bmi-child':'')+(item.archived?' bmi-archived':'');row.dataset.menuId=item.id;
      const handle=button(isMenuDivider(item)?'⠿ ─────────':'⠿',()=>{},item.label+' 끌어서 이동 (Alt와 위아래 방향키로도 이동)');handle.className='board-menu-drag-handle'+(isMenuDivider(item)?' bmi-divider-handle':'');row.append(handle);
      handle.addEventListener('keydown',event=>{
        if(!event.altKey||!['ArrowUp','ArrowDown'].includes(event.key))return;
        event.preventDefault();const peers=draft.filter(p=>(p.parentId||'')===(item.parentId||'')),at=peers.findIndex(p=>p.id===item.id),offset=event.key==='ArrowUp'?-1:1;
        if(!peers[at+offset])return;draft=moveMenu(draft,item.id,peers[at+offset].id,offset<0);render();
        [...list.querySelectorAll('[data-menu-id]')].find(e=>e.dataset.menuId===item.id)?.querySelector('.board-menu-drag-handle')?.focus();
      });
      const options=document.createElement('div');options.className='bmi-options';options.hidden=true;
      if(!isMenuDivider(item)) {
        const input=document.createElement('input');input.value=item.label;input.dataset.id=item.id;input.maxLength=24;input.setAttribute('aria-label',item.label+' 메뉴 이름');input.oninput=()=>{item.label=input.value;status.textContent='수정 후 저장을 눌러 주세요.';};row.append(input);
        if(item.id!=='all') {
          const select=document.createElement('select');select.setAttribute('aria-label',item.label+' 상위 메뉴');select.append(new Option('큰 메뉴',''));
          draft.filter(parent=>parent.id!==item.id&&!parent.parentId&&!parent.archived&&!isMenuDivider(parent)&&parent.id!=='all').forEach(parent=>select.append(new Option('↳ '+parent.label,parent.id)));
          select.value=item.parentId||'';select.disabled=draft.some(child=>child.parentId===item.id);
          select.onchange=()=>{item.parentId=select.value;render();};options.append(select);
          if(!item.parentId&&!item.archived)row.append(button('+',()=>addItem(item.id),item.label+' 작은 메뉴 추가'));
        }
      }
      if(item.id!=='all') {
        const hide=button(item.archived?'복원':isMenuDivider(item)?'×':'숨기기',()=>{if(isMenuDivider(item))draft=draft.filter(entry=>entry.id!==item.id);else {item.archived=!item.archived;draft.filter(child=>child.parentId===item.id).forEach(child=>child.archived=item.archived);}render();},item.label+(isMenuDivider(item)?' 삭제':item.archived?' 복원':' 숨기기'));
        if(isMenuDivider(item))row.append(hide);
        else {
          options.append(hide);const more=button('⋯',()=>{options.hidden=!options.hidden;more.setAttribute('aria-expanded',String(!options.hidden));},item.label+' 설정');more.setAttribute('aria-expanded','false');row.append(more);
        }
      }
      row.append(options);list.append(row);
      const next=draft[index+1];list.append(gap(index+1,next?.parentId||''));
    });
    status.textContent='오른쪽으로 끌어 큰 메뉴 안에 넣고, 왼쪽으로 끌어 꺼내세요.';
  }
  enableMenuDragging(list,(id,target,before,placement)=>{if(busy)return;draft=moveMenu(draft,id,target,before,placement);render();}, {
    canNest:(id,targetId)=>{const source=draft.find(i=>i.id===id),target=draft.find(i=>i.id===targetId);return source&&target&&source.id!=='all'&&target.id!=='all'&&!target.parentId&&!target.archived&&!isMenuDivider(target)&&!draft.some(child=>child.parentId===id);}
  });
  function close(){if(busy)return;active=false;editor.remove();if(host){host.hidden=false;host.style.removeProperty("display");}}
  addEventListener('beforeunload',event=>{if(active&&JSON.stringify(draft)!==JSON.stringify(original)){event.preventDefault();event.returnValue='';}});
  return {open(){if(active||busy)return;scope=getScope();original=clone(getItems());draft=clone(original);host=getBar();host.hidden=true;host.style.setProperty("display","none","important");host.after(editor);active=true;render();},close,isOpen:()=>active};
}
