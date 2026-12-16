export const defaultBoardBanners = [
  {id:'center',title:'헬스보이짐 수내점',image:'기구존사진1.jpg',url:'index.html#facility',enabled:true,caption:'오늘의 움직임이,\n내일의 나를 만듭니다.',detail:'HEALTHBOYGYM SUNAE · 시설 둘러보기'},
  {id:'pilates',title:'센터 둘러보기',image:'community-mood-v2.jpg',url:'index.html#facility',enabled:true,caption:'나에게 집중하는 시간.',detail:'HEALTHBOYGYM SUNAE · 센터 안내'},
  {id:'trainer',title:'트레이너 소개',image:'community-trainer-v1.jpg',url:'index.html#trainer',enabled:true,caption:'목표를 함께하는\n전문가를 만나보세요.',detail:'HEALTHBOYGYM SUNAE · 트레이너 소개'}
];
const localImages=new Set(defaultBoardBanners.map(item=>item.image));
// Firestore maps may arrive in a different key order from cached snapshots.
// Preserve array order (banner order), but compare map fields canonically.
export function boardBannerFingerprint(value){
  function canonical(item){
    if(Array.isArray(item))return item.map(canonical);
    if(item&&typeof item==='object')return Object.fromEntries(Object.keys(item).sort().map(key=>[key,canonical(item[key])]));
    return item;
  }
  return JSON.stringify(canonical(value));
}
export function bannerLink(value){
  if(!value)return '';
  try{const url=new URL(value,'https://healthboygym40.com/');if(!['http:','https:'].includes(url.protocol))throw Error();return url.href;}catch{throw Error('연결 주소는 http:// 또는 https:// 웹 주소로 입력해 주세요.');}
}
export function bannerVideo(value){
  if(!value)return '';
  try{const url=new URL(value,'https://healthboygym40.com/');if(url.protocol!=='https:'||! /\.(mp4|webm)$/i.test(url.pathname))throw Error();return url.href;}catch{throw Error('영상은 https://로 시작하는 MP4 또는 WebM 파일 주소를 입력해 주세요.');}
}
export function validateBoardBanners(items){
  if(!Array.isArray(items)||items.length>6)throw Error('PC 배너는 최대 6개까지 등록할 수 있어요.');
  const ids=new Set();
  const result=items.map(item=>{
    const id=String(item.id||'');if(!/^[\w-]{1,80}$/.test(id)||ids.has(id))throw Error('배너 번호가 올바르지 않아요. 다시 열어 주세요.');ids.add(id);
    const title=String(item.title||'').trim();if(!title||title.length>80)throw Error('배너 이름을 1~80자로 입력해 주세요.');
    const image=String(item.image||'');if(!localImages.has(image)&&(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)||image.length>240000))throw Error('사진을 다시 업로드해 주세요.');
    const result={id,title,image,url:bannerLink(String(item.url||'').trim()),enabled:item.enabled!==false};
    const caption=String(item.caption||'').trim(),detail=String(item.detail||'').trim();
    if(caption.length>120||detail.length>180)throw Error('큰 제목은 120자, 보조 문구는 180자 이내로 입력해 주세요.');
    result.caption=caption;result.detail=detail;result.video=bannerVideo(String(item.video||'').trim());
    if(item.mediaType==='video'&&!result.video)throw Error('새 영상 배너에 MP4 또는 WebM 주소를 입력해 주세요.');
    result.mediaType=result.video?'video':'image';
    return result;
  });
  if(new TextEncoder().encode(JSON.stringify(result)).length>850000)throw Error('배너 사진의 전체 용량이 큽니다. 사용하지 않는 사진을 제외한 뒤 저장해 주세요.');
  return result;
}
export function shiftBanner(items,index,offset){const next=index+offset;if(next<0||next>=items.length)return false;[items[index],items[next]]=[items[next],items[index]];return true;}
export async function prepareBoardBanner(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('JPG, PNG, WEBP 이미지를 20 MB 이하로 선택해 주세요.');
  const bitmap=await createImageBitmap(file);
  try{
    if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>80000000)throw Error('이미지 크기가 너무 큽니다. 가로 2560px 정도로 줄여 주세요.');
    const canvas=document.createElement('canvas');let previousSize='';
    // Resize from the original bitmap at every step, so repeated encoding
    // does not accumulate blur. Keep aspect ratio and never upscale uploads.
    for(const width of [2560,2240,1920,1600,1280,1024,800,640,480]){
      const scale=Math.min(1,width/bitmap.width,(width*9/16)/bitmap.height);
      const targetWidth=Math.max(1,Math.round(bitmap.width*scale));
      const targetHeight=Math.max(1,Math.round(bitmap.height*scale));
      const size=`${targetWidth}x${targetHeight}`;if(size===previousSize)continue;previousSize=size;
      canvas.width=targetWidth;canvas.height=targetHeight;
      const context=canvas.getContext('2d');context.fillStyle='#111';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      for(const quality of [.92,.84,.74]){
        const data=canvas.toDataURL('image/jpeg',quality);
        if(data.startsWith('data:image/jpeg;base64,')&&data.length<=240000)return data;
      }
    }
    throw Error('사진을 처리하지 못했어요. JPG 또는 PNG로 다시 저장한 뒤 선택해 주세요.');
  }finally{bitmap.close();}
}
