export const MAX_ATTACHMENT_BYTES = 500 * 1024;
export const MAX_ATTACHMENTS = 5;
export const ALLOWED_EXTENSIONS = ['pdf','hwp','hwpx','doc','docx','xls','xlsx','ppt','pptx','txt','csv','zip','jpg','jpeg','png','webp'];
export function fileSize(bytes){return bytes >= 1024 ? `${(bytes/1024).toFixed(1)} KB` : `${bytes} B`;}
export function validateAttachments(items){
  if(!Array.isArray(items) || items.length > MAX_ATTACHMENTS) throw Error('첨부파일은 최대 5개까지 등록할 수 있어요.');
  let total=0;
  for(const item of items){
    const extension=String(item.name || '').split('.').pop().toLowerCase();
    if(!ALLOWED_EXTENSIONS.includes(extension)) throw Error('PDF, 한글, 문서, 이미지, ZIP 파일을 선택해 주세요.');
    if(!Number.isInteger(item.size) || item.size < 1 || item.size > MAX_ATTACHMENT_BYTES) throw Error('빈 파일은 첨부할 수 없으며 전체 파일은 500 KB 이하여야 해요.');
    const encoded=String(item.data || '');
    if(encoded.length !== 4*Math.ceil(item.size/3) || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw Error('첨부파일을 읽지 못했어요. 다시 선택해 주세요.');
    const padding=encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
    if(encoded.length/4*3-padding !== item.size) throw Error('첨부파일 크기가 올바르지 않아요.');
    if(typeof item.name !== 'string' || item.name.length > 160 || /[\x00-\x1f\/\\]/.test(item.name)) throw Error('파일 이름을 짧게 바꾼 뒤 다시 선택해 주세요.');
    total+=item.size;
  }
  if(total > MAX_ATTACHMENT_BYTES) throw Error('첨부파일 전체 용량은 500 KB 이하여야 해요.');
  return items;
}
export async function readAttachment(file){
  if(file.size > MAX_ATTACHMENT_BYTES) throw Error('첨부파일 전체 용량은 500 KB 이하여야 해요.');
  const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1] || '');r.onerror=()=>reject(Error('파일을 읽지 못했어요.'));r.readAsDataURL(file);});
  const item={name:file.name,size:file.size,data};validateAttachments([item]);return item;
}
export function renderPostAttachments(content,items){
  document.getElementById('postAttachments')?.remove();
  if(!Array.isArray(items) || !items.length) return;
  try{validateAttachments(items);}catch(error){console.warn(error);return;}
  const section=document.createElement('section');section.id='postAttachments';section.className='post-attachments';
  const heading=document.createElement('h3');heading.textContent=`첨부파일 ${items.length}`;section.append(heading);
  for(const item of items){
    const button=document.createElement('button');button.type='button';button.className='attachment-download';
    const name=document.createElement('span');name.textContent=item.name;
    const detail=document.createElement('small');detail.textContent=`${fileSize(item.size)} · 다운로드 ↓`;
    button.append(name,detail);
    button.addEventListener('click',()=>{
      const bytes=Uint8Array.from(atob(item.data),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      const link=document.createElement('a');link.href=url;link.download=item.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    });section.append(button);
  }
  content.after(section);
}
