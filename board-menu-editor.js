import {isMenuDivider} from './board-categories.js?v=inline-drag2';
import {arrangeMenu,moveMenu} from './board-menu-tree.js?v=inline-drag2';
import {enableMenuDragging} from './board-menu-drag.js?v=inline-drag2';

export function createBoardMenuEditor({getItems,getScope,save,getBar,getActive,select}) {
  let original=[],draft=[],scope='',host,busy=false,active=false,editId='';
  const clone=items=>items.map(item=>({...item}));
  const editor=document.createElement('section');editor.className='board-inline-editor bmi-direct';editor.setAttribute('aria-label','게시판 메뉴');
  const list=document.createElement('div');list.className='bmi-list';
  const tools=document.createElement('div');tools.className='bmi-direct-tools';
  const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const hidden=document.createElement('details');hidden.className='bmi-deleted';
  function button(text,action,label=text){const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.onclick=action;return b;}
  const add=button('+ 메뉴 추가',()=>addItem(''));tools.append(add);editor.append(list,tools,hidden,status);
  function reset(){original=clone(getItems());draft=arrangeMenu(original.filter(item=>!isMenuDivider(item)));editId='';}
  async function commit(){
    if(busy)return;
    const names=new Set();
    for(const item of draft.filter(i=>!i.archived)){
      item.label=item.label.trim().replace(/\s+/g,' ');const key=(item.parentId||'')+'|'+item.label;
      if(!item.label){status.textContent='메뉴 이름을 입력해 주세요.';return;}
      if(names.has(key)){status.textContent='같은 단계에 같은 이름의 메뉴가 있어요.';return;}names.add(key);
    }
    busy=true;editor.inert=true;editor.setAttribute('aria-busy','true');status.textContent='저장 중…';
    try{await save(scope,clone(draft),clone(original));reset();if(active)render();status.textContent='저장했어요.';}
    catch(error){if(!editId)draft=arrangeMenu(original.filter(item=>!isMenuDivider(item)));if(active)render();status.textContent=error.message||'저장하지 못했어요. 다시 시도해 주세요.';}
    finally{busy=false;editor.inert=false;editor.removeAttribute('aria-busy');}
  }
  function addItem(parentId){
    if(busy||editId)return;
    if(draft.length>=100){status.textContent='메뉴는 최대 100개까지 만들 수 있어요.';return;}
    const item={id:'custom_'+crypto.randomUUID(),label:'새 메뉴',archived:false};if(parentId)item.parentId=parentId;
    draft.push(item);editId=item.id;render();focusName();
  }
  function focusName(){const input=list.querySelector('input');input?.focus();input?.select();}
  function cancelEdit(){reset();render();status.textContent='수정을 취소했어요.';}
  function beginEdit(id){if(busy||editId)return;editId=id;render();focusName();}
  async function removeItem(id){
    if(busy||editId)return;
    draft.filter(item=>item.id===id||item.parentId===id).forEach(item=>item.archived=true);
    await commit();
  }
  function render(){
    list.replaceChildren();hidden.replaceChildren();draft=arrangeMenu(draft);
    for(const item of draft.filter(i=>!i.archived)){
      const row=document.createElement('div');row.className='bmi-row'+(item.parentId?' bmi-child':'')+(getActive()===item.id?' bmi-current':'');row.dataset.menuId=item.id;
      const handle=button('⠿',()=>{},item.label+' 끌어서 이동');handle.className='board-menu-drag-handle';row.append(handle);
      handle.addEventListener('keydown',event=>{
        if(editId||busy||!event.altKey||!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();
        const peers=draft.filter(i=>!i.archived&&(i.parentId||'')===(item.parentId||'')),at=peers.findIndex(i=>i.id===item.id),delta=event.key==='ArrowUp'?-1:1;
        if(peers[at+delta]){draft=moveMenu(draft,item.id,peers[at+delta].id,delta<0);render();commit();}
      });
      const actions=document.createElement('span');actions.className='bmi-direct-actions';
      if(editId===item.id){
        const input=document.createElement('input');input.value=item.label;input.maxLength=24;input.setAttribute('aria-label',item.label+' 메뉴 이름');input.oninput=()=>item.label=input.value;
        input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();commit();}if(event.key==='Escape'){event.preventDefault();cancelEdit();}});
        row.append(input);actions.append(button('저장',commit),button('취소',cancelEdit));
      }else{
        const name=button(item.label,()=>select(item.id));name.className='bmi-name';if(getActive()===item.id)name.setAttribute('aria-current','page');row.append(name);
        actions.append(button('수정',()=>beginEdit(item.id),item.label+' 수정'));
        if(item.id!=='all')actions.append(button('삭제',()=>removeItem(item.id),item.label+' 삭제'));
        if(item.id!=='all'&&!item.parentId)actions.append(button('+',()=>addItem(item.id),item.label+' 작은 메뉴 추가'));
      }
      row.append(actions);
      if(editId){handle.disabled=true;row.querySelectorAll('button').forEach(b=>{if(editId!==item.id)b.disabled=true;});}
      list.append(row);
    }
    add.disabled=Boolean(editId);
    const archived=draft.filter(i=>i.archived);hidden.hidden=!archived.length;
    if(archived.length){
      const summary=document.createElement('summary');summary.textContent='삭제한 메뉴 복원 ('+archived.length+')';hidden.append(summary);
      archived.forEach(item=>{const row=document.createElement('div');row.className='bmi-restore-row';const label=document.createElement('span');label.textContent=item.label;const restore=button('복원',async()=>{
        const parent=draft.find(i=>i.id===item.parentId);if(parent)parent.archived=false;item.archived=false;await commit();
      },item.label+' 복원');restore.disabled=Boolean(editId);row.append(label,restore);hidden.append(row);});
    }
  }
  enableMenuDragging(list,(id,target,before,placement)=>{
    if(busy||editId)return;const next=moveMenu(draft,id,target,before,placement);if(JSON.stringify(next)===JSON.stringify(draft))return;draft=next;render();commit();
  },{canNest:(id,targetId)=>{
    if(busy||editId)return false;const source=draft.find(i=>i.id===id),target=draft.find(i=>i.id===targetId);
    return source&&target&&source.id!=='all'&&target.id!=='all'&&!target.parentId&&!target.archived&&!draft.some(child=>child.parentId===id);
  }});
  addEventListener('beforeunload',event=>{if(active&&(busy||editId)){event.preventDefault();event.returnValue='';}});
  return {
    open(){
      if(active){if(busy||editId)return;if(scope!==getScope()||JSON.stringify(original)!==JSON.stringify(getItems())){scope=getScope();reset();}render();return;}
      scope=getScope();reset();host=getBar();host.hidden=true;host.style.setProperty('display','none','important');host.after(editor);active=true;render();
    },
    close(){active=false;editId='';editor.remove();if(host){host.hidden=false;host.style.removeProperty('display');}},
    isOpen:()=>active
  };
}
