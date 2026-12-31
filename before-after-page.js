import {db,authReady} from './firebase-index.js?v=verified-admin-menu';
import {collection,getDocs,query,where} from 'https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js';
import {renderComparisons} from './before-after-cards.js?v=label23';
import {createComparisonManager} from './before-after-manager.js?v=label23';
import {isPublicFeedPost,isComparisonPost} from './board-feed-data.js?v=text-menu1';
const host=document.querySelector('#local-cards'),status=document.querySelector('#local-status'),retry=document.querySelector('#local-retry');let admin=false,manager;
async function load(){retry.hidden=true;status.textContent='회원님들의 기록을 불러오는 중입니다.';try{const snapshots=await Promise.all(['free','review'].map(board=>getDocs(query(collection(db,'boards'),where('board','==',board)))));const posts=snapshots.flatMap(s=>s.docs.map(d=>({id:d.id,data:d.data()}))).filter(p=>isPublicFeedPost(p.data)&&isComparisonPost(p.data)&&p.data.beforeAfter);posts.sort((a,b)=>(b.data.createdAt?.toMillis?.()||0)-(a.data.createdAt?.toMillis?.()||0));host.replaceChildren();renderComparisons(host,posts,()=>true,()=>{},{admin,onEdit:id=>manager.edit(id),onArchive:id=>manager.archive(id)});status.textContent=posts.length?'':'수내점 회원님들의 변화 기록을 준비하고 있습니다.';}catch(error){status.textContent='수내점 기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';retry.hidden=false;console.error(error);}}
retry.onclick=load;void load();authReady.then(access=>{admin=Boolean(access.verifiedAdmin);if(admin){manager=createComparisonManager({db,host:document.querySelector('#local-manager'),onChanged:load});void load();}});
