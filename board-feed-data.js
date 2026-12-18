export const mainFeedDefinitions=[
 {id:'events',label:'현재 이벤트',english:'EVENTS',image:'community-event-marble-v1.jpg'},
 {id:'tips',label:'운동 정보',english:'WORKOUT TIPS',image:'community-members-v1.jpg'},
 {id:'news',label:'센터 소식',english:'CENTER NEWS',image:'community-mood-v2.jpg'}
];
export const feedDefinitions=[...mainFeedDefinitions,{id:'before_after',label:'회원님 비포 애프터',english:'BEFORE & AFTER',image:'community-members-v1.jpg'}];
export function feedForPost(data){
 if(feedDefinitions.some(feed=>feed.id===data.feed))return data.feed;
 const category=data.category||'';
 if(['before_after','pt','challenge'].includes(category)||data.board==='review')return 'before_after';
 if(['tips','workout','exercise','diet'].includes(category))return 'tips';
 if(data.isNotice||category==='notice'||data.board==='noticeboard')return 'events';
 return 'news';
}
export function isPublicFeedPost(data){return data.isPublic===true&&!data.isSecret&&!data.isAdminOnly&&!data.comparisonArchived&&data.board!=='infoboard'&&data.category!=='request';}
export function normalizeFeedCovers(value){return Object.fromEntries(mainFeedDefinitions.map(feed=>{const image=String(value?.[feed.id]||(feed.id==='tips'?value?.before_after:null)||feed.image);if(image!==feed.image&&(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)||image.length>240000))throw Error('기본 피드 사진을 다시 선택해 주세요.');return [feed.id,image];}));}

export function isComparisonPost(data){return Boolean(data.beforeAfter)||feedForPost(data)==='before_after';}
