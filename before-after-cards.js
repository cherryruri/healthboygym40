const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,f,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):f;
const image=v=>typeof v==='string'&&((/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.length<=240000)||/^https:\/\/[^\s<>"']+$/.test(v))?v:'';
export function normalizeComparison(value={}){
 const photo=key=>({image:image(value?.[key]?.image),x:num(value?.[key]?.x,50,0,100),y:num(value?.[key]?.y,50,0,100),zoom:num(value?.[key]?.zoom,1,.1,6),panX:num(value?.[key]?.panX,0,-200,200),panY:num(value?.[key]?.panY,0,-200,200)});
 return {member:String(value?.member||'').slice(0,40),trainer:String(value?.trainer||'').slice(0,60),before:photo('before'),after:photo('after')};
}
export function comparisonMarkup(value={},fallbackTitle='',fallbackImage=''){
 const d=normalizeComparison(value);const name=d.member?(d.member.endsWith('회원님')?d.member:d.member+' 회원님'):(fallbackTitle||'회원님');
 const photo=(key,label)=>{const q=d[key],src=q.image||(key==='before'?image(fallbackImage):'');return '<div class="ba-photo" data-photo-key="'+key+'" style="--ba-pan-x:'+q.panX+'%;--ba-pan-y:'+q.panY+'%;--ba-x:'+q.x+'%;--ba-y:'+q.y+'%;--ba-zoom:'+q.zoom+'">'+(src?'<img src="'+esc(src)+'" alt="'+label+' 사진" loading="lazy" decoding="async">':'<span class="ba-placeholder">'+label+'</span>')+'</div>';};
 return '<div class="ba-card-head"><h2>'+esc(name)+'</h2>'+(d.trainer?'<p>담당 트레이너 : <span>'+esc(d.trainer)+'</span></p>':'')+'</div><div class="ba-photo-pair">'+photo('before','BEFORE')+photo('after','AFTER')+'</div>';
}
export function loadComparisonCSS(){if(document.querySelector('[data-comparison-css]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./before-after-cards.css?v=freecrop19',import.meta.url).href;link.dataset.comparisonCss='';document.head.append(link);}
export function renderComparisons(host,posts,canOpen,onDenied){
 loadComparisonCSS();const grid=document.createElement('div');grid.className='ba-post-grid';
 posts.forEach(({id,data})=>{const card=document.createElement('a');card.className='ba-result-card';card.href='post.html?id='+encodeURIComponent(id);card.innerHTML=comparisonMarkup(data.beforeAfter,data.title,data.thumbnailDataUrl);card.addEventListener('click',e=>{if(!canOpen(data)){e.preventDefault();onDenied(id,data);}});grid.append(card);});host.append(grid);
}

export function panComparisonPhoto(photo,dx,dy,width,height){return {...photo,panX:num((photo.panX||0)+dx/Math.max(1,width)*100,0,-200,200),panY:num((photo.panY||0)+dy/Math.max(1,height)*100,0,-200,200)};}
export function fitComparisonZoom(width,height,imageWidth,imageHeight){if(!width||!height||!imageWidth||!imageHeight)return 1;return Math.max(.1,Math.min(6,Math.min(width/imageWidth,height/imageHeight)/Math.max(width/imageWidth,height/imageHeight)));}
