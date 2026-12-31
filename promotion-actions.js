export const MAX_RESULT_IMAGE = 850000;
export const fallbackPromotionUrl = 'https://m.booking.naver.com/booking/6/bizes/593585/items/6533348';
export function normalizePromotionAction(value) {
  if (!value || value.type === 'link') return {type:'link'};
  if (value.type !== 'image') throw Error('버튼 동작을 다시 선택해 주세요.');
  const image = String(value.image || '');
  if (image.length > (image.startsWith('data:image/gif;')?7*1024*1024:MAX_RESULT_IMAGE) || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) throw Error('버튼을 누르면 보여줄 이미지를 첨부해 주세요.');
  return {type:'image',image,message:String(value.message||'').trim().slice(0,120),fileName:String(value.fileName||'').slice(0,120)};
}
export function promotionHasAction(item) {
  return item.action?.type === 'image' ? Boolean(item.action.image) : Boolean(item.url);
}
export async function encodePromotionResult(upload) {
  if(upload?.type==='image/gif'){
    if(upload.size>5*1024*1024)throw Error('GIF는 5MB 이하로 첨부해 주세요.');
    const signature=new TextDecoder().decode(await upload.slice(0,6).arrayBuffer());
    if(!['GIF87a','GIF89a'].includes(signature))throw Error('올바른 GIF 파일을 선택해 주세요.');
    return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('GIF를 읽지 못했어요.'));reader.readAsDataURL(upload);});
  }
  if (!['image/png','image/jpeg','image/webp'].includes(upload?.type)) throw Error('PNG, JPG, WEBP, GIF 이미지를 선택해 주세요.');
  if (upload.size > 20*1024*1024) throw Error('20MB 이하의 이미지를 선택해 주세요.');
  const source=URL.createObjectURL(upload);
  try {
    const image=new Image();image.src=source;await image.decode();
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    for(const maximum of [1600,1200,960,720,540]) {
      const scale=Math.min(1,maximum/Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      // Do not paint a background: transparent PNG artwork keeps its transparency.
      context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
      for(const type of ['image/png','image/webp']) {
        const encoded=canvas.toDataURL(type,0.94);
        if(encoded.length<=MAX_RESULT_IMAGE)return encoded;
      }
    }
    throw Error('이미지 용량이 큽니다. 크기를 줄여 다시 첨부해 주세요.');
  } finally {URL.revokeObjectURL(source);}
}
export function createPromotionResultViewer() {
  if(!document.querySelector('[data-promotion-result-css]')){
    const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./promotion-result.css?v=gif2',import.meta.url).href;css.dataset.promotionResultCss='';document.head.append(css);
  }
  const dialog=document.createElement('dialog');dialog.className='promotion-result';dialog.setAttribute('aria-label','이벤트 결과');
  const close=document.createElement('button');close.type='button';close.className='promotion-result-close';close.textContent='×';close.setAttribute('aria-label','이벤트 결과 닫기');
  const heading=document.createElement('h2');heading.id='promotion-result-heading-'+crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);
  const image=document.createElement('img');image.className='promotion-result-image';
  const status=document.createElement('p');status.setAttribute('role','status');
  const done=document.createElement('button');done.type='button';done.className='promotion-result-done';done.textContent='확인';
  dialog.append(close,heading,image,status,done);document.body.append(dialog);
  close.addEventListener('click',()=>dialog.close());done.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
  let opener;
  dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();});
  image.addEventListener('error',()=>{image.hidden=true;status.textContent='이미지를 불러오지 못했어요. 닫고 다시 눌러 주세요.';});
  image.addEventListener('load',()=>{image.hidden=false;status.textContent='';});
  return {show(value,trigger){const action=normalizePromotionAction(value);if(action.type!=='image')return;opener=trigger||document.activeElement;heading.textContent=action.message||'이벤트 선물이 도착했어요!';image.alt=action.message||'이벤트 결과 이미지';image.hidden=false;status.textContent='';image.src=action.image;if(!dialog.open)dialog.showModal();close.focus();},close(){if(dialog.open)dialog.close();}};
}
