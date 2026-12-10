import {readAttachment,validateAttachments,fileSize,MAX_ATTACHMENT_BYTES,ALLOWED_EXTENSIONS} from './post-attachments.js?v=editor-files1';
export function setupEditorTools(content){
  let attachments=[],range=null,busy=false;
  const list=document.getElementById('attachmentList'),status=document.getElementById('attachmentStatus'),input=document.getElementById('postFiles'),add=document.getElementById('addAttachment');
  input.accept=ALLOWED_EXTENSIONS.map(ext=>'.'+ext).join(',');
  function remember(){const selection=window.getSelection();if(selection?.rangeCount && content.contains(selection.getRangeAt(0).commonAncestorContainer))range=selection.getRangeAt(0).cloneRange();}
  function restore(){content.focus();if(range && content.contains(range.commonAncestorContainer)){const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}}
  function command(name,value=null){restore();document.execCommand(name,false,value);remember();count();}
  function count(){document.getElementById('editorWordCount').textContent=`${(content.textContent || '').replace(/\s/g,'').length.toLocaleString()}자`;}
  document.addEventListener('selectionchange',remember);content.addEventListener('input',count);
  document.querySelectorAll('.editor-toolbar button[data-command]').forEach(button=>{
    button.addEventListener('mousedown',event=>event.preventDefault());
    button.addEventListener('click',()=>{command(button.dataset.command);if(['bold','italic','underline','strikeThrough'].includes(button.dataset.command))button.setAttribute('aria-pressed',String(document.queryCommandState(button.dataset.command)));});
  });
  document.getElementById('blockStyle').addEventListener('change',event=>{command('formatBlock',event.target.value);event.target.value='p';});
  document.getElementById('fontSizeSelect').addEventListener('change',event=>{
    if(!range || range.collapsed) return;
    restore();const span=document.createElement('span');span.style.fontSize=event.target.value+'px';span.append(range.extractContents());range.insertNode(span);range.selectNodeContents(span);remember();
  });
  document.getElementById('insertTable').addEventListener('click',()=>command('insertHTML','<table><tbody><tr><th>항목</th><th>내용</th></tr><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>'));
  const imageInput=document.getElementById('bodyImage');
  document.getElementById('insertImage').addEventListener('click',()=>{remember();imageInput.click();});
  imageInput.addEventListener('change',async()=>{
    const file=imageInput.files[0];imageInput.value='';if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>10*1024*1024){alert('JPG, PNG, WEBP 사진을 10 MB 이하로 선택해 주세요.');return;}
    try{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const image=document.createElement('img');image.src=canvas.toDataURL('image/jpeg',.8);image.alt=file.name.replace(/\.[^.]+$/,'');command('insertHTML',image.outerHTML+'<p><br></p>');}catch{alert('사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요.');}
  });
  const dialog=document.getElementById('editorLinkDialog'),url=document.getElementById('linkUrl'),label=document.getElementById('linkText');
  document.getElementById('insertLink').addEventListener('click',()=>{remember();url.value='';label.value=range?.toString() || '';dialog.showModal();});
  document.getElementById('cancelLink').addEventListener('click',()=>dialog.close());
  dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();let parsed;try{parsed=new URL(url.value);if(!['https:','http:'].includes(parsed.protocol))throw Error();}catch{url.setCustomValidity('http:// 또는 https:// 주소를 입력해 주세요.');url.reportValidity();return;}url.setCustomValidity('');const link=document.createElement('a');link.href=parsed.href;link.textContent=label.value.trim() || parsed.href;link.target='_blank';link.rel='noopener noreferrer';dialog.close();command('insertHTML',link.outerHTML);});url.addEventListener('input',()=>url.setCustomValidity(''));
  function render(){list.replaceChildren();for(const [index,item] of attachments.entries()){const li=document.createElement('li'),name=document.createElement('span'),size=document.createElement('small'),remove=document.createElement('button');name.textContent=item.name;size.textContent=fileSize(item.size);remove.type='button';remove.textContent='제외';remove.disabled=busy;remove.setAttribute('aria-label',item.name+' 첨부 제외');remove.addEventListener('click',()=>{attachments.splice(index,1);render();status.textContent='파일을 제외했어요. 글을 저장하면 반영됩니다.';});li.append(name,size,remove);list.append(li);}add.disabled=busy;}
  add.addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{const files=[...input.files];input.value='';if(!files.length)return;busy=true;render();status.classList.remove('error');status.textContent='파일을 준비하고 있어요…';try{if(attachments.length+files.length>5)throw Error('첨부파일은 최대 5개까지 등록할 수 있어요.');if(attachments.reduce((sum,f)=>sum+f.size,0)+files.reduce((sum,f)=>sum+f.size,0)>MAX_ATTACHMENT_BYTES)throw Error('첨부파일 전체 용량은 500 KB 이하여야 해요.');const next=[...attachments,...await Promise.all(files.map(readAttachment))];validateAttachments(next);attachments=next;status.textContent='파일 준비 완료 · 게시글을 저장하면 함께 등록됩니다.';}catch(error){status.textContent=error.message;status.classList.add('error');}finally{busy=false;render();}});
  count();return {get(){if(busy)throw Error('첨부파일 준비가 끝난 뒤 저장해 주세요.');return validateAttachments(attachments).map(item=>({...item}));},load(items){attachments=Array.isArray(items)?items:[];render();count();}};
}
