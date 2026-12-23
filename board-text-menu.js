import{doc,getDoc,runTransaction,serverTimestamp}from'https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js';
import{mainFeedDefinitions,feedForPost,isPublicFeedPost,isComparisonPost}from'./board-feed-data.js?v=text-menu1';
import{normalizeFeedMenus,applyFeedMenus}from'./board-feed-menu.js?v=text-menu1';
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./board-text-menu.css?v=text-menu1',import.meta.url).href;document.head.append(css);
export function createFeedPortal({db,toolbar,onSelect,onWrite}){
 const ref=doc(db,'siteSettings','boardFeedCovers');let selected=null,admin=false,posts=[];
 const section=document.createElement('section');section.className='feed-portal';section.setAttribute('aria-label','게시판 메뉴');
 const intro=document.createElement('div');intro.className='feed-portal-intro';
 const edit=document.createElement('button');edit.type='button';edit.textContent='메뉴 관리';edit.hidden=true;
 const write=document.createElement('button');write.type='button';write.textContent='글쓰기';write.hidden=true;write.addEventListener('click',()=>onWrite(selected||mainFeedDefinitions[0].id));intro.append(edit,write);
 const grid=document.createElement('nav');grid.className='feed-primary-grid';grid.setAttribute('aria-label','소식 분류');section.append(intro,grid);toolbar.before(section);
 const heading=document.createElement('div');heading.className='feed-results-heading';heading.tabIndex=-1;heading.hidden=true;toolbar.before(heading);
 function paint(){
  grid.replaceChildren();
  [{id:null,label:'전체',english:'ALL'},...mainFeedDefinitions].forEach(feed=>{
   const button=document.createElement('button');button.type='button';button.className='feed-primary-card';button.dataset.feed=feed.id||'all';
   const small=document.createElement('small');small.textContent=feed.english;small.hidden=!feed.english;
   const title=document.createElement('strong');title.textContent=feed.label;
   const count=document.createElement('span');count.className='feed-cover-count';count.textContent=String(posts.filter(post=>isPublicFeedPost(post.data)&&!isComparisonPost(post.data)&&(!feed.id||feedForPost(post.data)===feed.id)).length);
   button.append(small,title,count);button.setAttribute('aria-pressed',String(feed.id===selected));
   button.addEventListener('click',()=>{selected=feed.id;onSelect(feed.id);paint();});grid.append(button);
  });
  heading.hidden=true;edit.hidden=!admin;write.hidden=!admin;
 }
 edit.addEventListener('click',async()=>{
  edit.disabled=true;
  try{
   const snap=await getDoc(ref),initial=snap.exists()?snap.data():{},baseline=JSON.stringify(initial.menus??null);
   const draft=normalizeFeedMenus(initial.menus,initial.designs).map(item=>({...item}));
   const dialog=document.createElement('dialog');dialog.className='feed-menu-editor';
   dialog.innerHTML='<h2>메뉴 관리</h2><p>메뉴 이름과 순서를 바꿀 수 있어요. 추가한 메뉴는 글쓰기 분류에도 표시됩니다.</p><div data-menu-list></div><button type="button" data-add>메뉴 추가</button><p role="status" aria-live="polite"></p><footer><button type="button" data-cancel>취소</button><button type="button" data-save>저장하기</button></footer>';
   document.body.append(dialog);const list=dialog.querySelector('[data-menu-list]'),status=dialog.querySelector('[role=status]');let busy=false;
   const close=()=>{if(!busy){dialog.close();dialog.remove();}};
   function rows(){
    list.replaceChildren();draft.forEach((item,index)=>{
     const row=document.createElement('section');row.className='feed-menu-row';
     const name=document.createElement('label');name.textContent='메뉴 이름';const input=document.createElement('input');input.type='text';input.maxLength=40;input.value=item.label;input.addEventListener('input',()=>{item.label=input.value;});name.append(input);
     const english=document.createElement('label');english.textContent='영문 설명 (선택)';const sub=document.createElement('input');sub.type='text';sub.maxLength=60;sub.value=item.english;sub.addEventListener('input',()=>{item.english=sub.value;});english.append(sub);
     const actions=document.createElement('div');actions.className='feed-menu-actions';
     [['위로',-1],['아래로',1]].forEach(([label,delta])=>{const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-label',`${item.label||'새 메뉴'} ${label}`);button.disabled=index+delta<0||index+delta>=draft.length;button.addEventListener('click',()=>{[draft[index],draft[index+delta]]=[draft[index+delta],draft[index]];rows();});actions.append(button);});
     row.append(name,english,actions);list.append(row);
    });dialog.querySelector('[data-add]').disabled=draft.length>=20;
   }
   rows();dialog.querySelector('[data-add]').addEventListener('click',()=>{if(busy||draft.length>=20)return;draft.push({id:'menu-'+crypto.randomUUID(),label:'새 메뉴',english:''});rows();list.lastElementChild.querySelector('input').focus();});
   dialog.querySelector('[data-cancel]').addEventListener('click',close);dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
   dialog.querySelector('[data-save]').addEventListener('click',async()=>{
    if(busy)return;
    try{
     const menus=normalizeFeedMenus(draft);busy=true;dialog.querySelectorAll('input,button').forEach(el=>el.disabled=true);status.textContent='저장하고 있어요…';
     await runTransaction(db,async transaction=>{const current=await transaction.get(ref);if(JSON.stringify(current.exists()?current.data().menus??null:null)!==baseline)throw Error('다른 창에서 메뉴가 바뀌었어요. 닫고 다시 열어 주세요.');transaction.set(ref,{menus,updatedAt:serverTimestamp()},{merge:true});});
     applyFeedMenus(menus);paint();busy=false;close();
    }catch(error){busy=false;dialog.querySelectorAll('input,button').forEach(el=>el.disabled=false);status.textContent=error.message||'저장하지 못했습니다. 다시 시도해 주세요.';}
   });dialog.showModal();
  }catch(error){alert('메뉴를 불러오지 못했습니다. '+error.message);}finally{edit.disabled=false;}
 });
 paint();return{section,heading,update(value){selected=value.selected;admin=value.admin;posts=value.posts;section.hidden=!value.enabled;paint();}};
}
