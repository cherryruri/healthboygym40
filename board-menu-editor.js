import {isMenuDivider} from './board-categories.js?v=inline-tree1';
import {arrangeMenu,moveMenu} from './board-menu-tree.js?v=inline-tree1';
import {enableMenuDragging} from './board-menu-drag.js';

export function createBoardMenuEditor({getItems,getScope,save,getBar,onClose}) {
  let draft=[], original=[], scope='', host, busy=false, active=false;
  const clone=items=>items.map(item=>({...item}));
  const editor=document.createElement('section'); editor.className='board-inline-editor';
  editor.setAttribute('aria-label','게시판 메뉴 바로 편집');
  const tip=document.createElement('p'); tip.textContent='이름을 눌러 수정 · ⠿를 끌어 순서 변경';
  const list=document.createElement('div'); list.className='bmi-list';
  const status=document.createElement('p'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
  const tools=document.createElement('div'); tools.className='bmi-tools';
  function button(text,action,label=text) {const b=document.createElement('button'); b.type='button'; b.textContent=text;b.setAttribute('aria-label',label);b.onclick=action;return b;}
  const add=button('+ 큰 메뉴',()=>addItem(''));
  const divider=button('+ 구분선',()=>{if(draft.length>=100)return;draft.push({id:'divider_'+crypto.randomUUID(),label:'구분선',kind:'divider'});render();});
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
  tools.append(add,divider,saveButton,cancel);editor.append(tip,list,tools,status);
  function addItem(parentId) {
    if(draft.length>=100){status.textContent='메뉴는 최대 100개까지 만들 수 있어요.';return;}
    const item={id:'custom_'+crypto.randomUUID(),label:'새 메뉴',archived:false};if(parentId)item.parentId=parentId;draft.push(item);render();
    const input=[...list.querySelectorAll('input')].find(e=>e.dataset.id===item.id);input?.focus();input?.select();
  }
  function render() {
    draft=arrangeMenu(draft);list.replaceChildren();
    for(const item of draft) {
      const row=document.createElement('div');row.className='bmi-row'+(item.parentId?' bmi-child':'')+(item.archived?' bmi-archived':'');row.dataset.menuId=item.id;
      const handle=button('⠿',()=>{},item.label+' 끌어서 순서 변경');handle.className='board-menu-drag-handle';row.append(handle);
      if(isMenuDivider(item)){const line=document.createElement('span');line.className='bmi-line';line.textContent='구분선';row.append(line);}
      else {
        const input=document.createElement('input');input.value=item.label;input.dataset.id=item.id;input.maxLength=24;input.setAttribute('aria-label',item.label+' 메뉴 이름');input.oninput=()=>{item.label=input.value;status.textContent='수정 후 저장을 눌러 주세요.';};row.append(input);
        if(item.id!=='all') {
          const select=document.createElement('select');select.setAttribute('aria-label',item.label+' 상위 메뉴');select.append(new Option('큰 메뉴',''));
          draft.filter(parent=>parent.id!==item.id&&!parent.parentId&&!parent.archived&&!isMenuDivider(parent)&&parent.id!=='all').forEach(parent=>select.append(new Option('↳ '+parent.label,parent.id)));
          select.value=item.parentId||'';
          select.disabled=draft.some(child=>child.parentId===item.id);
          select.onchange=()=>{item.parentId=select.value;render();};row.append(select);
          if(!item.parentId&&!item.archived)row.append(button('+',()=>addItem(item.id),item.label+' 작은 메뉴 추가'));
        }
      }
      const actions=document.createElement('div');actions.className='bmi-actions';
      const peers=draft.filter(peer=>(peer.parentId||'')===(item.parentId||''));const index=peers.findIndex(peer=>peer.id===item.id);
      [-1,1].forEach(offset=>{const arrow=button(offset<0?'↑':'↓',()=>{draft=moveMenu(draft,item.id,peers[index+offset].id,offset<0);render();},item.label+(offset<0?' 위로':' 아래로'));arrow.disabled=!peers[index+offset];actions.append(arrow);});
      if(item.id!=='all')actions.append(button(item.archived?'복원':isMenuDivider(item)?'삭제':'숨김',()=>{if(isMenuDivider(item))draft=draft.filter(entry=>entry.id!==item.id);else {item.archived=!item.archived;draft.filter(child=>child.parentId===item.id).forEach(child=>child.archived=item.archived);}render();}));
      row.append(actions);list.append(row);
    }
    status.textContent='작은 메뉴의 상위 메뉴는 선택 목록에서 바꿀 수 있어요.';
  }
  enableMenuDragging(list,(id,target,before)=>{if(busy)return;draft=moveMenu(draft,id,target,before);render();});
  function close(){if(busy)return;active=false;editor.remove();if(host)host.hidden=false;}
  addEventListener('beforeunload',event=>{if(active&&JSON.stringify(draft)!==JSON.stringify(original)){event.preventDefault();event.returnValue='';}});
  return {open(){if(active||busy)return;scope=getScope();original=clone(getItems());draft=clone(original);host=getBar();host.hidden=true;host.style.setProperty("display","none","important");host.after(editor);active=true;render();},close,isOpen:()=>active};
}
