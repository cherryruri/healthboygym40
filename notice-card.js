const stylesheet = document.createElement('link');
stylesheet.rel='stylesheet';stylesheet.href=new URL('./notice-card.css?v=portrait1',import.meta.url).href;document.head.append(stylesheet);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=(value,fallback,min,max)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
export function normalizeNoticeDesign(value={}){
  if(!value||typeof value!=='object')value={};
  return {title:String(value.title||'').slice(0,100),description:String(value.description||'').slice(0,180),shade:number(value.shade,68,0,90),x:number(value.x,50,0,100),y:number(value.y,50,0,100),align:value.align==='center'?'center':'left',position:value.position==='top'?'top':'bottom'};
}
export function noticeCardMarkup({image='',title='',date='',label='공지문',design={}}){
  const d=normalizeNoticeDesign(design);
  const safeImage=/^(https:\/\/|data:image\/(?:png|jpe?g|webp|gif);base64,)/i.test(image)?image:'';
  return `<div class="notice-poster" data-position="${d.position}" style="--poster-shade:${d.shade/100};--poster-x:${d.x}%;--poster-y:${d.y}%;text-align:${d.align}">${safeImage?`<img src="${escape(safeImage)}" alt="" loading="lazy" decoding="async">`:'<span class="notice-poster-placeholder" aria-hidden="true">H</span>'}<div class="notice-poster-shade"></div><div class="notice-poster-copy"><small>${escape(label)}</small><h2>${escape(d.title||title||'공지사항')}</h2>${d.description?`<p>${escape(d.description)}</p>`:''}<time>${escape(date)}</time></div><span class="notice-poster-brand" aria-hidden="true">HEALTHBOYGYM</span></div>`;
}
export function createNoticeDesigner({host,getImage,getTitle,isVisible}){
  const section=document.createElement('section');section.className='notice-designer';
  section.innerHTML=`<div class="notice-design-head"><strong>PC 공지 카드 디자인</strong><p>3:4 세로형 카드 · 사진과 글씨는 따로 저장됩니다. 아래 미리보기에 바로 반영됩니다.</p></div><div class="notice-design-layout"><div class="notice-design-fields"><label>카드 제목<textarea data-design="title" rows="3" maxlength="100" placeholder="비워 두면 게시글 제목을 사용합니다"></textarea></label><label>짧은 설명<textarea data-design="description" rows="3" maxlength="180" placeholder="행사 일정이나 소개를 입력하세요"></textarea></label><label>글씨 위치<select data-design="position"><option value="bottom">아래쪽</option><option value="top">위쪽</option></select></label><label>글씨 정렬<select data-design="align"><option value="left">왼쪽</option><option value="center">가운데</option></select></label><label>배경 어둡기 <output data-shade-output></output><input data-design="shade" type="range" min="0" max="90" value="68"></label><label>사진 가로 위치<input data-design="x" type="range" min="0" max="100" value="50"></label><label>사진 세로 위치<input data-design="y" type="range" min="0" max="100" value="50"></label><button type="button" data-reset>기본 배치로 되돌리기</button><p class="notice-design-help">사진은 위의 ‘이미지 선택’에서 올려주세요. 글씨가 포함되지 않은 사진을 사용하면 가장 깔끔해요. 모바일 목록은 기존 형태를 유지합니다.</p></div><div class="notice-design-preview"><span>실시간 미리보기</span><div data-poster-preview></div></div></div>`;
  host.append(section);
  const fields=[...section.querySelectorAll('[data-design]')];
  const get=()=>normalizeNoticeDesign(Object.fromEntries(fields.map(el=>[el.dataset.design,el.value])));
  const photoHelp=host.querySelector('.thumbnail-preview-panel>p'),originalHelp=photoHelp?.textContent;
  function refresh(){section.hidden=!isVisible();host.classList.toggle('has-notice-designer',!section.hidden);if(photoHelp)photoHelp.textContent=section.hidden?originalHelp:'카드에 사용할 사진을 올려주세요. 원본 비율을 유지하며, 사진의 위치는 아래에서 조절할 수 있습니다. 본문에는 자동으로 들어가지 않습니다.';if(section.hidden)return;const d=get();section.querySelector('[data-shade-output]').textContent=d.shade+'%';section.querySelector('[data-poster-preview]').innerHTML=noticeCardMarkup({image:getImage(),title:getTitle(),label:'NOTICE',design:d});}
  function load(value){const d=normalizeNoticeDesign(value);fields.forEach(el=>el.value=d[el.dataset.design]);refresh();}
  section.addEventListener('input',refresh);section.addEventListener('change',refresh);
  section.querySelector('[data-reset]').addEventListener('click',()=>{const d=get();load({...d,shade:68,x:50,y:50,align:'left',position:'bottom'});});
  load({});return {get,load,refresh};
}
