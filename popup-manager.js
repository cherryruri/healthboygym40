import {serializePromotionAssets} from './promotion-assets.js?v=gif2';
import {normalizePromotionAction,encodePromotionResult,createPromotionResultViewer,fallbackPromotionUrl} from './promotion-actions.js?v=gif2';
import { doc, writeBatch } from "https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js";
import { db } from "./firebase-index.js?v=verified-admin-menu";
import { authReady } from "./firebase-index.js?v=verified-admin-menu";
import { bookingUrl, loadPromotions, promotionCollection, promotionButtonSettings, defaultButtonLabel, promotionActionRef } from "./promotions.js?v=gif2";

const access = document.querySelector("#access");
const manager = document.querySelector("#manager");
const form = document.querySelector("#popup-form");
const name = document.querySelector("#popup-title");
const buttonName = document.querySelector("#popup-button-label");
const url = document.querySelector("#popup-url");
const file = document.querySelector("#popup-image");
const preview = document.querySelector("#popup-preview");
const list = document.querySelector("#popup-list");
const status = document.querySelector("#manager-status");
const cancel = document.querySelector("#cancel-edit");
const actionType=document.querySelector('#popup-action');
const resultFile=document.querySelector('#popup-result-file');
const resultMessage=document.querySelector('#popup-result-message');
const resultPreview=document.querySelector('#popup-result-preview');
const resultFields=document.querySelector('#popup-result-fields');
let resultPreviewUrl;
let resultViewer;
function syncActionFields(){const attached=actionType.value==='image';if(attached&&(!buttonName.value||buttonName.value===defaultButtonLabel))buttonName.value='복 받기';document.querySelector('#popup-link-fields').hidden=attached;url.required=!attached;resultFields.hidden=!attached;resultFile.required=attached&&!editing?.action?.image;}
actionType.addEventListener('change',syncActionFields);
resultFile.addEventListener('change',()=>{if(resultPreviewUrl)URL.revokeObjectURL(resultPreviewUrl);resultPreviewUrl=resultFile.files[0]?URL.createObjectURL(resultFile.files[0]):undefined;showResultPreview(resultPreviewUrl||editing?.action?.image);});
function showResultPreview(source=''){document.querySelector('#popup-result-filename').textContent=source?'첨부 이미지: '+(resultFile.files[0]?.name||editing?.action?.fileName||'현재 이미지 유지'):'';resultPreview.hidden=!source;if(source)resultPreview.src=source;else resultPreview.removeAttribute('src');}
document.querySelector('#preview-result').addEventListener('click',async event=>{const b=event.currentTarget;b.disabled=true;try{const upload=resultFile.files[0];const action=normalizePromotionAction({type:'image',image:upload?await encodePromotionResult(upload):editing?.action?.image,message:resultMessage.value});resultViewer ||= createPromotionResultViewer();resultViewer.show(action,b);}catch(error){status.textContent=error.message;}finally{b.disabled=false;}});
const historyView = new URLSearchParams(location.search).get("history") === "1";
document.querySelectorAll(".popup-view-tabs a").forEach(link => {
  const selected = link.href.includes("history=1") === historyView;
  if (selected) link.setAttribute("aria-current", "page");
});
if (historyView) {
  document.querySelector("h1").textContent = "지난 팝업 히스토리";
  document.querySelector("#published-title").textContent = "종료된 팝업";
  document.querySelector('.popup-manager a[href="traffic.html"]').href = "traffic.html?history=1";
}
let editing = null;
let previewUrl;

function showPreview(source = "") {
  preview.hidden = !source;
  if (source) preview.src = source;
  else preview.removeAttribute("src");
}

function resetForm(popup = null) {
  editing = popup;
  if(resultPreviewUrl)URL.revokeObjectURL(resultPreviewUrl);resultPreviewUrl=undefined;
  form.reset();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  name.value = popup?.title ?? "";
  buttonName.value = popup?.buttonLabel ?? defaultButtonLabel;
  url.value = popup?.url ?? "";
  actionType.value=popup?.action?.type||'link';resultMessage.value=popup?.action?.message||'복 받았습니다!';
  showResultPreview(popup?.action?.image);syncActionFields();
  file.required = !popup;
  cancel.hidden = !popup;
  document.querySelector("#form-title").textContent = popup ? "팝업 수정" : historyView ? "히스토리에서 수정할 팝업을 선택하세요" : "팝업 추가";
  form.hidden = historyView && !popup;
  showPreview(popup?.image);
}

file.addEventListener("change", () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = file.files[0] ? URL.createObjectURL(file.files[0]) : undefined;
  showPreview(previewUrl || editing?.image);
});
cancel.addEventListener("click", () => resetForm());

async function encodeImage(upload) {
  const source = URL.createObjectURL(upload);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    for (const maximum of [1200, 960, 720, 540]) {
      const scale = Math.min(1, maximum / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#111";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL("image/jpeg", 0.84);
      if (encoded.length <= 490000) return encoded;
    }
    throw new Error("이미지 용량이 너무 큽니다.");
  } finally {
    URL.revokeObjectURL(source);
  }
}

async function refresh() {
  const active = (await loadPromotions()).filter(popup => Boolean(popup.archived) === historyView);
  list.replaceChildren();
  if (!active.length) list.textContent = historyView ? "지난 팝업 히스토리가 없습니다." : "게시 중인 팝업이 없습니다.";
  for (const popup of active) {
    const row = document.createElement("article");
    row.className = "popup-manager-row";
    const thumbnail = document.createElement("img");
    thumbnail.src = popup.image;
    thumbnail.alt = "";
    const title = document.createElement("strong");
    title.textContent = popup.title;
    const kind=document.createElement('small');kind.className='popup-action-kind';kind.textContent=popup.action?.type==='image'?'첨부 이미지 표시':'링크 연결';title.append(kind);
    const actions = document.createElement("div");
    actions.className = "popup-manager-actions";
    const edit = document.createElement("button");
    edit.textContent = "수정";
    edit.addEventListener("click", () => {
      resetForm(popup);
      name.focus();
    });
    const remove = document.createElement("button");
    remove.textContent = "삭제";
    remove.addEventListener("click", () => {
      if (!confirm(popup.title + (historyView ? " 팝업을 지난 히스토리와 통계 목록에서 삭제할까요?" : " 팝업을 종료하고 지난 히스토리로 옮길까요?"))) return;
      const { id, ...data } = popup;
      void save(id, { ...data, archived: true, ...(historyView ? {historyHidden: true} : {}) }, historyView ? "히스토리 목록에서 삭제했습니다." : "팝업을 종료하고 지난 히스토리로 옮겼습니다.");
    });
    actions.append(edit, remove);
    row.append(thumbnail, title, actions);
    list.append(row);
  }
}

async function save(id, data, message) {
  manager.inert = true;
  access.hidden = false;
  access.textContent = "저장 중…";
  status.textContent = "";
  try {
    const { buttonLabel, action, coverGif, posterImage, ...fields } = await data;
    if(posterImage)fields.image=posterImage;
    const assets=serializePromotionAssets(action,coverGif,id);
    const resultAction=normalizePromotionAction(action);
    const batch = writeBatch(db);
    batch.set(doc(promotionCollection, id), fields);
    batch.set(promotionButtonSettings, { [id]: buttonLabel || defaultButtonLabel }, { merge: true });
    batch.set(promotionActionRef(id),assets.metadata);
    for(const chunk of assets.chunks)batch.set(doc(db,'siteSettings',chunk.key),{data:chunk.data});
    await batch.commit();
    resetForm();
    try {
      await refresh();
      status.textContent = message;
    } catch {
      status.textContent = message + " 목록을 다시 보려면 새로고침해 주세요.";
    }
  } catch (error) {
    status.textContent = error.code ? "저장하지 못했습니다. 이미지나 연결 상태를 확인하고 다시 시도해 주세요." : error.message;
  } finally {
    access.hidden = true;
    manager.inert = false;
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = name.value.trim();
  const isImage=actionType.value==="image";
  // Keep a valid booking fallback for older clients; current clients use the explicit action.
  const link = isImage ? (editing?.url || fallbackPromotionUrl) : bookingUrl(url.value.trim());
  if (!title || !link) {
    status.textContent = "팝업 이름과 네이버 예약 페이지 주소를 입력해 주세요.";
    (title ? url : name).focus();
    return;
  }
  const upload = file.files[0];
  const popup = editing;
  if(!upload&&!popup?.image){status.textContent="팝업 대표 이미지를 첨부해 주세요.";return;}
  const data = (async () => ({
    action: isImage ? normalizePromotionAction({type:'image',image:resultFile.files[0]?await encodePromotionResult(resultFile.files[0]):popup?.action?.image,message:resultMessage.value,fileName:resultFile.files[0]?.name||popup?.action?.fileName}) : {type:'link'},
    title, url: link, buttonLabel: buttonName.value.trim() || (isImage ? '복 받기' : defaultButtonLabel),
    archived: Boolean(popup?.archived),
    image: upload ? await encodeImage(upload) : (popup.posterImage||popup.image),
    coverGif:upload?(upload.type==='image/gif'?await encodePromotionResult(upload):''):(popup.coverGif||''),
    theme: upload ? "" : popup.theme
  }))();
  void save(popup?.id || "promo-" + crypto.randomUUID(), data, popup?.archived ? "지난 팝업 정보를 수정했습니다." : "팝업을 게시했습니다.");
});

const { verifiedAdmin } = await authReady;
if (verifiedAdmin) {
  try {
    await refresh();
    resetForm();
    manager.hidden = false;
    access.hidden = true;
  } catch {
    access.textContent = "팝업 목록을 불러오지 못했습니다. 새로고침해 주세요.";
  }
} else {
  access.textContent = "관리자 계정으로 로그인하면 팝업을 관리할 수 있습니다.";
}
