const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,f,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):f;
const image=v=>typeof v==='string'&&((/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.length<=240000)||/^https:\/\/[^\s<>"']+$/.test(v))?v:'';
export function normalizeComparison(value={}){
 const photo=q=>({image:image(q?.image),x:num(q?.x,50,0,100),y:num(q?.y,50,0,100),zoom:num(q?.zoom,1,.1,6),panX:num(q?.panX,0,-200,200),panY:num(q?.panY,0,-200,200)});
 const metrics=Object.fromEntries(['weight','muscle','fatMass','fatPercent'].map(key=>[key,Object.fromEntries(['before','after'].map(side=>{const v=value?.metrics?.[key]?.[side];return [side,v===''||v==null||!Number.isFinite(Number(v))?'':String(num(v,0,0,key==='fatPercent'?100:500))];}))]));
 return {member:String(value?.member||'').slice(0,40),trainer:String(value?.trainer||'').slice(0,60),challenge:typeof value?.challenge==='boolean'?value.challenge:/바디챌린지/.test(value?.member||''),opinion:String(value?.opinion||'').slice(0,1000),metrics,before:photo(value?.before),after:photo(value?.after),slides:Array.isArray(value?.slides)?value.slides.slice(0,3).map(pair=>({before:photo(pair?.before),after:photo(pair?.after)})):[]};
}
export const comparisonMetrics=[['weight','체중','kg'],['muscle','골격근량','kg'],['fatMass','체지방량','kg'],['fatPercent','체지방률','%']];
export function comparisonPairs(value){const d=normalizeComparison(value);return [{before:d.before,after:d.after},...d.slides];}
export function comparisonPairMarkup(value={},fallbackImage=''){
 const d=normalizeComparison(value);
 const photo=(key,label)=>{const q=d[key],src=q.image||(key==='before'?image(fallbackImage):'');return '<div class="ba-photo" data-photo-key="'+key+'" style="--ba-pan-x:'+q.panX+'%;--ba-pan-y:'+q.panY+'%;--ba-x:'+q.x+'%;--ba-y:'+q.y+'%;--ba-zoom:'+q.zoom+'">'+(src?'<img src="'+esc(src)+'" alt="'+label+' 사진" loading="lazy" decoding="async">':'<span class="ba-placeholder">'+label+'</span>')+'</div>';};
 return '<div class="ba-photo-pair">'+photo('before','BEFORE')+photo('after','AFTER')+'</div>';
}
export function comparisonMarkup(value={},fallbackTitle='',fallbackImage=''){
 const d=normalizeComparison(value);const name=d.member?(d.member.endsWith('회원님')?d.member:d.member+' 회원님'):(fallbackTitle||'회원님');
 return '<div class="ba-card-head"><h2>'+esc(name)+'</h2>'+(d.trainer?'<p>담당 트레이너 : <span>'+esc(d.trainer)+'</span></p>':'')+'</div><div class="ba-gallery-stage">'+comparisonPairMarkup(d,fallbackImage)+'</div><div class="ba-pair-labels"><span>BEFORE</span><span>AFTER</span></div><table class="ba-metrics"><caption class="ba-sr-only">'+esc(name)+' 신체 변화</caption><thead class="ba-sr-only"><tr><th>항목</th><th>BEFORE</th><th>AFTER</th></tr></thead><tbody>'+comparisonMetrics.map(([key,label,unit])=>'<tr><th scope="row">'+label+'</th><td>'+esc(d.metrics[key].before===''?'—':d.metrics[key].before+' '+unit)+'</td><td>'+esc(d.metrics[key].after===''?'—':d.metrics[key].after+' '+unit)+'</td></tr>').join('')+'</tbody></table>'+(d.opinion?'<p class="ba-opinion">'+esc(d.opinion)+'</p>':'');
}
export function loadComparisonCSS(){if(document.querySelector('[data-comparison-css]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./before-after-cards.css?v=member21',import.meta.url).href;link.dataset.comparisonCss='';document.head.append(link);}
export function renderComparisons(host,posts,canOpen,onDenied,options={}){
 loadComparisonCSS();
 for(const challenge of [true,false]){
 const group=posts.filter(({data})=>normalizeComparison(data.beforeAfter).challenge===challenge&&!data.comparisonArchived&&canOpen(data));if(!group.length)continue;
 const section=document.createElement('section');section.className='ba-results-section';const heading=document.createElement('h2');heading.className='ba-group-heading';heading.textContent=challenge?'BODY CHALLENGE · 바디챌린지 참가자':'MEMBER STORIES · 회원 변화';section.append(heading);const grid=document.createElement('div');grid.className='ba-post-grid';
 group.forEach(({id,data})=>{const card=document.createElement('article');card.className='ba-result-card'+(challenge?' ba-is-challenge':'');card.innerHTML=comparisonMarkup(data.beforeAfter,data.title,data.thumbnailDataUrl);setupComparisonGallery(card,data.beforeAfter);if(options.admin){const tools=document.createElement('div');tools.className='ba-card-actions';for(const [label,action] of [['수정',options.onEdit],['삭제',options.onArchive]]){const button=document.createElement('button');button.type='button';button.textContent=label;button.addEventListener('click',()=>action?.(id,data));tools.append(button);}card.append(tools);}grid.append(card);});section.append(grid);host.append(section);
 }
}
let galleryTimer=null;const galleries=new Map();
export function setupComparisonGallery(card,value){
 const pairs=comparisonPairs(value).filter(pair=>pair.before.image&&pair.after.image);if(pairs.length<2)return;
 const stage=card.querySelector('.ba-gallery-stage');let index=0,paused=false,changing=false,last=Date.now();
 const controls=document.createElement('div');controls.className='ba-gallery-controls';controls.innerHTML='<button type="button" data-prev aria-label="이전 비교 사진">‹</button><span role="status" aria-live="off"></span><button type="button" data-next aria-label="다음 비교 사진">›</button><button type="button" data-pause aria-label="사진 자동 전환 일시정지">Ⅱ</button>';stage.after(controls);const status=controls.querySelector('[role=status]'),pause=controls.querySelector('[data-pause]');const paint=()=>{status.textContent=(index+1)+' / '+pairs.length;pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'사진 자동 전환 재생':'사진 자동 전환 일시정지');};
 async function go(next){if(changing||!card.isConnected)return;next=(next+pairs.length)%pairs.length;if(next===index)return;changing=true;const layer=document.createElement('div');layer.className='ba-gallery-next';layer.innerHTML=comparisonPairMarkup(pairs[next]);layer.setAttribute('aria-hidden','true');stage.append(layer);try{const ready=await Promise.all([...layer.querySelectorAll('img')].map(img=>img.decode().then(()=>true,()=>false)));if(!card.isConnected||ready.some(x=>!x)){layer.remove();return;}await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(!card.isConnected)return;layer.classList.add('ba-gallery-ready');await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion:reduce)').matches?0:750));if(!card.isConnected)return;stage.innerHTML=comparisonPairMarkup(pairs[next]);index=next;paint();}finally{changing=false;last=Date.now();}}
 controls.querySelector('[data-prev]').addEventListener('click',()=>go(index-1));controls.querySelector('[data-next]').addEventListener('click',()=>go(index+1));pause.addEventListener('click',()=>{paused=!paused;last=Date.now();paint();});paint();galleries.set(card,()=>{if(!document.hidden&&!paused&&!changing&&!card.matches(':hover,:focus-within')&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&Date.now()-last>5000)go(index+1);});
 if(!galleryTimer)galleryTimer=setInterval(()=>{for(const [element,tick]of galleries){if(!element.isConnected)galleries.delete(element);else tick();}if(!galleries.size){clearInterval(galleryTimer);galleryTimer=null;}},1000);
}

export function panComparisonPhoto(photo,dx,dy,width,height){return {...photo,panX:num((photo.panX||0)+dx/Math.max(1,width)*100,0,-200,200),panY:num((photo.panY||0)+dy/Math.max(1,height)*100,0,-200,200)};}
export function fitComparisonZoom(width,height,imageWidth,imageHeight){if(!width||!height||!imageWidth||!imageHeight)return 1;return Math.max(.1,Math.min(6,Math.min(width/imageWidth,height/imageHeight)/Math.max(width/imageWidth,height/imageHeight)));}
