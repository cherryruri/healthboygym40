import {createNoticeDesigner,normalizeNoticeDesign,noticeCardMarkup} from './notice-card.js?v=cover13';
export function normalizeFeedDesigns(value={}){
 return Object.fromEntries(['events','before_after','news'].map(id=>[id,{...normalizeNoticeDesign(value?.[id]),eyebrow:typeof value?.[id]?.eyebrow==='string'?value[id].eyebrow.slice(0,60):null}]));
}
export function paintFeedCover(button,feed,image,design,count){
 const d=normalizeNoticeDesign(design);
 button.innerHTML=noticeCardMarkup({image:new URL(image,location.href).href,title:feed.label,label:design?.eyebrow??feed.english,design:d});
 const arrow=document.createElement('span');arrow.className='feed-cover-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='↘';button.append(arrow);
 button.setAttribute('aria-label',(d.title||feed.label)+' · '+count+'개의 소식 보기');
}
export function mountFeedDesigner(host,feed,getImage,value){
 const eyebrow=document.createElement('label');eyebrow.textContent='작은 영문 문구 · 비우면 숨김';const input=document.createElement('input');input.type='text';input.maxLength=60;input.value=value?.eyebrow??feed.english;eyebrow.append(input);host.append(eyebrow);
 const designer=createNoticeDesigner({host,getImage:()=>new URL(getImage(),location.href).href,getTitle:()=>feed.label,isVisible:()=>true,getLabel:()=>input.value});
 designer.load(value||{});
 const heading=host.querySelector('.notice-design-head strong');heading.textContent=feed.label+' 디자인';
 const refresh=()=>{designer.refresh();const small=host.querySelector('.notice-poster-copy>small');if(small)small.textContent=input.value;};
 input.addEventListener('input',refresh);
 host.addEventListener('input',()=>{const small=host.querySelector('.notice-poster-copy>small');if(small)small.textContent=input.value;});
 host.addEventListener('pointerup',()=>queueMicrotask(()=>{const small=host.querySelector('.notice-poster-copy>small');if(small)small.textContent=input.value;}));
 refresh();return {get:()=>({...designer.get(),eyebrow:input.value}),refresh};
}
