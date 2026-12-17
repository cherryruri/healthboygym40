const stylesheet = document.createElement('link');
stylesheet.rel='stylesheet';stylesheet.href=new URL('./notice-card.css?v=wrap4',import.meta.url).href;document.head.append(stylesheet);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=(value,fallback,min,max)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
export function normalizeNoticeDesign(value={}){
  if(!value||typeof value!=='object')value={};
  return {title:String(value.title||'').slice(0,100),description:String(value.description||'').slice(0,180),titleSize:number(value.titleSize,20,14,36),titleWeight:Math.round(number(value.titleWeight,600,300,800)/100)*100,descriptionSize:number(value.descriptionSize,13,10,20),descriptionWeight:Math.round(number(value.descriptionWeight,400,300,700)/100)*100,shade:number(value.shade,68,0,90),x:number(value.x,50,0,100),y:number(value.y,50,0,100),zoom:number(value.zoom,1,1,2),align:value.align==='center'?'center':'left',position:value.position==='top'?'top':'bottom'};
}
export function noticeCardMarkup({image='',title='',date='',label='공지문',design={}}){
  const d=normalizeNoticeDesign(design);
  const safeImage=/^(https:\/\/|data:image\/(?:png|jpe?g|webp|gif);base64,)/i.test(image)?image:'';
  return `<div class="notice-poster" data-position="${d.position}" style="--poster-shade:${d.shade/100};--poster-x:${d.x}%;--poster-y:${d.y}%;--poster-zoom:${d.zoom};--poster-title-size:${d.titleSize}px;--poster-title-scale:${d.titleSize};--poster-title-weight:${d.titleWeight};--poster-description-size:${d.descriptionSize}px;--poster-description-scale:${d.descriptionSize};--poster-description-weight:${d.descriptionWeight};text-align:${d.align}">${safeImage?`<img src="${escape(safeImage)}" alt="" loading="lazy" decoding="async">`:'<span class="notice-poster-placeholder" aria-hidden="true">H</span>'}<div class="notice-poster-shade"></div><div class="notice-poster-copy"><small>${escape(label)}</small><h2>${escape(d.title||title||'공지사항')}</h2>${d.description?`<p>${escape(d.description)}</p>`:''}<time>${escape(date)}</time></div><span class="notice-poster-brand" aria-hidden="true">HEALTHBOYGYM</span></div>`;
}
export function createNoticeDesigner({host,getImage,getTitle,isVisible}){
  const section=document.createElement('section');section.className='notice-designer';
  section.innerHTML=`<div class="notice-design-head"><strong>PC 공지 카드 디자인</strong><p>3:4 세로형 카드 · 사진과 글씨는 따로 저장됩니다. 미리보기와 실제 카드의 줄바꿈이 같은 비율로 표시됩니다.</p></div><div class="notice-design-layout"><div class="notice-design-fields"><label>카드 제목 · Enter로 줄바꿈<textarea data-design="title" rows="3" maxlength="100" placeholder="비워 두면 게시글 제목을 사용합니다"></textarea></label><label>짧은 설명<textarea data-design="description" rows="3" maxlength="180" placeholder="행사 일정이나 소개를 입력하세요"></textarea></label><div class="notice-type-controls"><label>제목 크기 <output data-title-size-output></output><input data-design="titleSize" type="range" min="14" max="36" step="1" value="20"></label><label>제목 굵기<select data-design="titleWeight"><option value="300">얇게</option><option value="400">보통</option><option value="500">중간</option><option value="600">약간 두껍게</option><option value="700">두껍게</option><option value="800">아주 두껍게</option></select></label><label>설명 크기 <output data-description-size-output></output><input data-design="descriptionSize" type="range" min="10" max="20" step="1" value="13"></label><label>설명 굵기<select data-design="descriptionWeight"><option value="300">얇게</option><option value="400">보통</option><option value="500">중간</option><option value="600">약간 두껍게</option><option value="700">두껍게</option></select></label></div><label>글씨 위치<select data-design="position"><option value="bottom">아래쪽</option><option value="top">위쪽</option></select></label><label>글씨 정렬<select data-design="align"><option value="left">왼쪽</option><option value="center">가운데</option></select></label><label>배경 어둡기 <output data-shade-output></output><input data-design="shade" type="range" min="0" max="90" value="68"></label><label>사진 확대 <output data-zoom-output></output><input data-design="zoom" type="range" min="1" max="2" step="0.01" value="1"></label><label>사진 가로 위치<input data-design="x" type="range" min="0" max="100" value="50"></label><label>사진 세로 위치<input data-design="y" type="range" min="0" max="100" value="50"></label><button type="button" data-reset>기본 배치로 되돌리기</button><p class="notice-design-help">사진은 위의 ‘이미지 선택’에서 올려주세요. 글씨가 포함되지 않은 사진을 사용하면 가장 깔끔해요. 모바일 목록은 기존 형태를 유지합니다.</p></div><div class="notice-design-preview"><span>실시간 미리보기 · 실제 카드 비율</span><div data-poster-preview tabindex="0" role="group" aria-label="사진 위치 미리보기 · 마우스로 드래그하거나 방향키로 조절"></div><p class="notice-drag-help">사진을 잡고 위아래·좌우로 움직여 보세요.<br>방향키로도 미세 조절할 수 있어요.</p></div></div>`;
  host.append(section);
  const fields=[...section.querySelectorAll('[data-design]')];
  const get=()=>normalizeNoticeDesign(Object.fromEntries(fields.map(el=>[el.dataset.design,el.value])));
  const photoHelp=host.querySelector('.thumbnail-preview-panel>p'),originalHelp=photoHelp?.textContent;
  function refresh(){section.hidden=!isVisible();host.classList.toggle('has-notice-designer',!section.hidden);if(photoHelp)photoHelp.textContent=section.hidden?originalHelp:'카드에 사용할 사진을 올려주세요. 원본 비율을 유지하며, 사진의 위치는 아래에서 조절할 수 있습니다. 본문에는 자동으로 들어가지 않습니다.';if(section.hidden)return;const d=get();section.querySelector('[data-title-size-output]').textContent=d.titleSize+'px · 기준 크기';section.querySelector('[data-description-size-output]').textContent=d.descriptionSize+'px · 기준 크기';section.querySelector('[data-shade-output]').textContent=d.shade+'%';section.querySelector('[data-zoom-output]').textContent=Math.round(d.zoom*100)+'%';section.querySelector('[data-poster-preview]').innerHTML=noticeCardMarkup({image:getImage(),title:getTitle(),date:new Intl.DateTimeFormat('ko-KR').format(new Date()).replace(/\.$/,''),label:'NOTICE',design:d});}
  function load(value){const d=normalizeNoticeDesign(value);fields.forEach(el=>el.value=d[el.dataset.design]);refresh();}
  section.addEventListener('input',refresh);section.addEventListener('change',refresh);
  section.querySelector('[data-reset]').addEventListener('click',()=>{const d=get();load({...d,shade:68,x:50,y:50,zoom:1,align:'left',position:'bottom'});});

  const preview=section.querySelector('[data-poster-preview]');
  const field=name=>fields.find(el=>el.dataset.design===name);
  let drag=null;
  preview.addEventListener('dragstart',event=>event.preventDefault());
  preview.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary)return;
    const image=preview.querySelector('img'),poster=preview.querySelector('.notice-poster');
    if(!image?.naturalWidth||!poster)return;
    const rect=poster.getBoundingClientRect();
    drag={pointer:event.pointerId,startX:event.clientX,startY:event.clientY,design:get(),width:rect.width,height:rect.height,imageWidth:image.naturalWidth,imageHeight:image.naturalHeight,moved:false};
    preview.setPointerCapture(event.pointerId);preview.focus({preventScroll:true});event.preventDefault();
  });
  preview.addEventListener('pointermove',event=>{
    if(!drag||drag.pointer!==event.pointerId)return;
    const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
    if(!drag.moved&&Math.hypot(dx,dy)<3)return;
    drag.moved=true;preview.classList.add('is-dragging');
    const next=dragNoticePhoto({...drag,dx,dy});
    for(const name of ['x','y','zoom'])field(name).value=next[name];
    const poster=preview.querySelector('.notice-poster');
    poster.style.setProperty('--poster-x',next.x+'%');poster.style.setProperty('--poster-y',next.y+'%');poster.style.setProperty('--poster-zoom',next.zoom);
    section.querySelector('[data-zoom-output]').textContent=Math.round(next.zoom*100)+'%';
    event.preventDefault();
  });
  const endDrag=event=>{if(!drag||event.pointerId!==drag.pointer)return;drag=null;preview.classList.remove('is-dragging');if(preview.hasPointerCapture(event.pointerId))preview.releasePointerCapture(event.pointerId);refresh();};
  preview.addEventListener('pointerup',endDrag);preview.addEventListener('pointercancel',endDrag);preview.addEventListener('lostpointercapture',endDrag);
  preview.addEventListener('keydown',event=>{
    const key=event.key;if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)||!getImage())return;
    event.preventDefault();const d=get(),zoom=Math.max(d.zoom,1.12),step=event.shiftKey?10:2;
    field('zoom').value=zoom;
    if(key==='ArrowUp'||key==='ArrowDown')field('y').value=Math.max(0,Math.min(100,d.y+(key==='ArrowUp'?step:-step)));
    else field('x').value=Math.max(0,Math.min(100,d.x+(key==='ArrowLeft'?step:-step)));
    refresh();
  });
  load({});return {get,load,refresh};
}

export function dragNoticePhoto({design,width,height,imageWidth,imageHeight,dx,dy}){
  const d=normalizeNoticeDesign(design),zoom=Math.max(d.zoom,1.12);
  const scale=Math.max(width/imageWidth,height/imageHeight);
  const overflowX=imageWidth*scale*zoom-width,overflowY=imageHeight*scale*zoom-height;
  return {...d,zoom,x:overflowX>.01?Math.max(0,Math.min(100,d.x-dx/overflowX*100)):d.x,y:overflowY>.01?Math.max(0,Math.min(100,d.y-dy/overflowY*100)):d.y};
}
