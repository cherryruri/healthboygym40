import {arrangeMenu} from './board-menu-tree.js?v=inline-tree1';
import { doc, getDoc, runTransaction } from "https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js";

export const isCustomCategory = value => /^custom_[a-f0-9-]{36}$/.test(value);

export const isMenuDivider = item => /^divider_[a-z0-9_-]{1,80}$/.test(item?.id || "");

export function mergeBoardMenuItems(defaults, saved){
  const menus = defaults.map(item=>saved.find(entry=>entry.id === item.id) || item);
  menus.push(...saved.filter(item=>isCustomCategory(item.id) || isMenuDivider(item)));
  const positions = new Map(menus.map((item,index)=>[item.id,index]));
  menus.sort((a,b)=>(a.order ?? positions.get(a.id)) - (b.order ?? positions.get(b.id)));
  // Convert previously attached lines into independent items on the next save.
  return arrangeMenu(menus.flatMap(item=>{
    const {dividerBefore, ...menu} = item;
    const dividerId = "divider_legacy_" + item.id;
    if(!dividerBefore || menus.some(entry=>entry.id === dividerId)) return [menu];
    return [{id:dividerId, label:"구분선", kind:"divider", archived:Boolean(item.archived)}, menu];
  }));
}

function categorySettings(db, scope){
  return doc(db, "siteSettings", scope === "info" ? "infoBoardCategories" : "publicBoardCategories");
}

function readCategories(snapshot){
  const items = snapshot.data()?.items;
  return (Array.isArray(items) ? items : []).filter(item=>
    item && (isMenuDivider(item) || isCustomCategory(item.id) || ["all","notice","info_fc","info_health","info_pt","info_pilates"].includes(item.id)) && typeof item.label === "string" && item.label.length <= 24
  );
}

export async function loadBoardCategories(db, includeInfo = false){
  const [publicCategories, info] = await Promise.all([
    getDoc(categorySettings(db, "public")).then(readCategories),
    includeInfo ? getDoc(categorySettings(db, "info")).then(readCategories).catch(error=>{
      console.warn("인포게시판 분류를 불러오지 못했습니다.", error);
      return [];
    }) : []
  ]);
  return {public:publicCategories, info};
}

export async function changeBoardCategory(db, scope, change){
  const ref = categorySettings(db, scope);
  return runTransaction(db, async transaction=>{
    const items = change(readCategories(await transaction.get(ref)));
    transaction.set(ref, {items});
    return items;
  });
}
