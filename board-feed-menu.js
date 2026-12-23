import {doc,getDoc} from 'https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js';
import {mainFeedDefinitions,feedDefinitions} from './board-feed-data.js?v=text-menu1';
export function normalizeFeedMenus(value,legacy={}){
 const items=value===undefined?mainFeedDefinitions.map(item=>({...item,label:legacy[item.id]?.title||item.label})):value;
 if(!Array.isArray(items)||!items.length||items.length>20)throw Error('메뉴는 1개부터 20개까지 등록할 수 있어요.');
 const ids=new Set();
 return items.map(item=>{
  const id=String(item.id||''),label=String(item.label||'').trim(),english=String(item.english||'').trim();
  if(!/^(events|tips|news|menu-[a-z0-9-]{1,60})$/.test(id)||ids.has(id))throw Error('메뉴 정보가 올바르지 않습니다.');
  if(!label||label.length>40||english.length>60)throw Error('메뉴 이름은 1~40자, 영문 설명은 60자 이내로 입력해 주세요.');
  ids.add(id);return {id,label,english};
 });
}
export function applyFeedMenus(menus){
 mainFeedDefinitions.splice(0,mainFeedDefinitions.length,...menus);
 const comparison=feedDefinitions.find(item=>item.id==='before_after');
 feedDefinitions.splice(0,feedDefinitions.length,...menus,comparison);
}
let loading;
export function loadFeedMenus(db){
 return loading??=getDoc(doc(db,'siteSettings','boardFeedCovers')).then(snap=>{
  const settings=snap.exists()?snap.data():{};
  const menus=normalizeFeedMenus(settings.menus,settings.designs);applyFeedMenus(menus);return menus;
 }).catch(error=>{console.warn('게시판 메뉴를 불러오지 못했습니다.',error);return mainFeedDefinitions;});
}
