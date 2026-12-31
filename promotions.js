import {resolvePromotionAssets} from './promotion-assets.js?v=gif2';
import {normalizePromotionAction} from './promotion-actions.js?v=gif2';
import { collection, doc, getDoc, getDocs } from "https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js";
import { db } from "./firebase-index.js?v=verified-admin-menu";

const defaults = [
  { id: "new-member", title: "신규 회원 15% 할인", image: "home-new-member-november-2026.jpg?v=2", theme: "", archived: true,
    url: "https://m.booking.naver.com/booking/6/bizes/593585/items/6533348" },
  { id: "pilates", title: "필라테스 체험", image: "home-pilates-trial.jpg", theme: "pilates",
    url: "https://m.booking.naver.com/booking/6/bizes/593585/items/6528116?area=pll&lang=ko&startDate=2026-11-12&theme=place" },
  { id: "exam-discount", title: "수험생 할인", image: "home-exam-discount.png", theme: "exam",
    url: "https://m.booking.naver.com/booking/6/bizes/593585/items/8206620?area=pll&lang=ko&startDate=2026-11-16&theme=place" }
];

export const promotionCollection = collection(db, "homePromotions");
export const promotionButtonSettings = doc(db, "siteSettings", "homePromotionButtons");
export const promotionActionRef = id => doc(db, 'siteSettings', 'homePromotionAction_' + id);
export const defaultButtonLabel = "지금 바로 예약하기";

export function bookingUrl(value) {
  try {
    const url = new URL(value);
    if (url.origin === "https://m.booking.naver.com" && /^\/booking\/\d+\/bizes\/\d+(?:\/items\/\d+)?\/?$/.test(url.pathname)) return url.href;
  } catch {}
  return "";
}

export async function loadPromotions({activeOnly=false}={}) {
  const [snapshot, buttonSettings] = await Promise.all([
    getDocs(promotionCollection), getDoc(promotionButtonSettings)
  ]);
  const labels = buttonSettings.data() || {};
  const promotions = new Map(defaults.map(promotion => [promotion.id, { archived: false, ...promotion }]));
  const entries = snapshot.docs.sort((a, b) => a.id.localeCompare(b.id));
  for (const item of entries) {
    const data = item.data();
    promotions.set(item.id, { ...data, id: item.id, url: bookingUrl(data.url) });
  }
  return Promise.all([...promotions.values()].filter(popup => !popup.historyHidden && (!activeOnly || !popup.archived)).map(async popup => {
    let assets={action:{type:'link'},coverGif:''};
    try{assets=await resolvePromotionAssets((await getDoc(promotionActionRef(popup.id))).data(),async key=>(await getDoc(doc(db,'siteSettings',key))).data()?.data||'');}catch(error){console.warn('팝업 첨부 파일을 불러오지 못했습니다.',error);}
    return {...popup,posterImage:popup.image,coverGif:assets.coverGif,image:assets.coverGif||popup.image,action:assets.action,
    buttonLabel:typeof labels[popup.id]==='string'&&labels[popup.id].trim()?labels[popup.id].trim().slice(0,30):defaultButtonLabel};
  }));
}
