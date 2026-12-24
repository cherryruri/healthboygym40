import {doc,getDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.7.3/firebase-firestore.js';
import {db,authReady} from './firebase-index.js?v=verified-admin-menu';
import {boardBannerFingerprint,defaultBoardBanners,validateBoardBanners,bannerTextHTML,applyBannerTextStyle} from './board-banner-data.js?v=feature12';

const media=matchMedia('(min-width:769px)');
const params=new URLSearchParams(location.search);
const eligible=!location.pathname.endsWith('/before-after.html')&&!['infoboard','request','teen'].includes(params.get('board'))&&params.get('category')!=='request';
if(eligible){
  let started=false,hero,adminRow,manager,slides=[],active=0,timer=null,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,hover=false;
  const setting=doc(db,'siteSettings','boardDesktopBanners');
  const fingerprint=boardBannerFingerprint;
  function stop(){clearInterval(timer);timer=null;}
  let moving=false;
  function syncVideos(){hero?.querySelectorAll('video').forEach(video=>{if(media.matches&&!document.hidden&&!manager?.open&&video.closest('.bdb-slide').getAttribute('aria-hidden')!=='true'&&!video.closest('.bdb-slide').hidden){video.play().catch(()=>{});}else video.pause();});}
  function play(){stop();syncVideos();if(media.matches&&!document.hidden&&!paused&&!hover&&!manager?.open&&slides.length>1&&!hero?.contains(document.activeElement)){const video=hero.querySelector('.bdb-slide:not([hidden]) video');const delay=video?Math.max(6000,Math.min(60000,(video.duration||15)*1000)):6000;timer=setInterval(()=>{show(active+1);play();},delay);}}
  function show(index,manual=false){
    if(!slides.length||moving)return;
    const previous=active,next=(index+slides.length)%slides.length;
    const elements=[...hero.querySelectorAll('.bdb-slide')],outgoing=elements[previous],incoming=elements[next];
    const animate=previous!==next&&outgoing&&!outgoing.hidden&&media.matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&typeof outgoing.animate==='function';
    active=next;
    elements.forEach((element,i)=>{element.hidden=i!==active;element.inert=i!==active;element.setAttribute('aria-hidden',String(i!==active));if(i!==active)element.querySelectorAll('video').forEach(video=>video.pause());});
    if(animate){
      moving=true;outgoing.hidden=false;
      const direction=index<previous?-1:1;
      const options={duration:760,easing:'cubic-bezier(.22,1,.36,1)'};
      const exit=outgoing.animate([{transform:'translate3d(0,0,0)'},{transform:`translate3d(${-direction*100}%,0,0)`}],options);
      const enter=incoming.animate([{transform:`translate3d(${direction*100}%,0,0)`},{transform:'translate3d(0,0,0)'}],options);
      Promise.all([exit.finished,enter.finished]).catch(()=>{}).finally(()=>{outgoing.hidden=true;moving=false;});
    }
    hero.querySelectorAll('[data-bdb-index]').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===active)));
    hero.querySelector('.bdb-counter').textContent=`${String(active+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;
    syncVideos();
    if(manual){hero.querySelector('[role=status]').textContent=slides[active].title;play();}
  }
  function render(items){
    slides=validateBoardBanners(items).filter(item=>item.enabled);active=0;hero.replaceChildren();
    hero.hidden=!media.matches||!slides.length;document.body.classList.toggle('has-desktop-board-banner',media.matches&&slides.length>0);
    if(!slides.length){stop();return;}
    const stage=document.createElement('div');stage.className='bdb-stage';stage.style.overflow='hidden';
    slides.forEach((item,index)=>{
      const article=document.createElement('article');article.className='bdb-slide'+((item.caption||item.detail)?' bdb-has-copy':'')+(defaultBoardBanners.some(slide=>slide.image===item.image)?' bdb-default':'');article.setAttribute('aria-label',`${index+1} / ${slides.length} · ${item.title}`);article.hidden=index!==0;
      const art=document.createElement(item.url&&!item.video?'a':'div');art.className='bdb-art';if(item.url&&!item.video){art.href=item.url;art.setAttribute('aria-label',item.title);}const image=document.createElement('img');image.src=item.image;image.alt=item.title;image.decoding='async';if(index)image.loading='lazy';else image.fetchPriority='high';
      image.addEventListener('error',()=>{image.hidden=true;let fallback=art.querySelector('.bdb-copy');if(!fallback){fallback=document.createElement('div');fallback.className='bdb-copy';const text=document.createElement('p');text.textContent=item.title;fallback.append(text);art.append(fallback);}});
      art.append(image);if(item.video){const video=document.createElement('video');video.src=item.video;video.poster=item.image;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.controls=true;video.preload=index?'none':'metadata';video.setAttribute('aria-label',item.title+' 영상');video.addEventListener('loadedmetadata',()=>{if(!article.hidden)play();});video.addEventListener('error',()=>{video.hidden=true;image.hidden=false;});image.hidden=true;art.append(video);if(item.url){const link=document.createElement('a');link.className='bdb-video-link';link.href=item.url;link.textContent='자세히 보기 ↗';link.setAttribute('aria-label',item.title+' 자세히 보기');art.append(link);}}if(item.caption||item.detail){const copy=document.createElement('div');copy.className='bdb-copy';const title=document.createElement('p'),detail=document.createElement('small');const style=applyBannerTextStyle(copy,item);title.innerHTML=bannerTextHTML(item.caption,style.captionRuns);detail.innerHTML=bannerTextHTML(item.detail,style.detailRuns);copy.append(title,detail);art.append(copy);}article.append(art);stage.append(article);
    });hero.append(stage);
    for(const [direction,label,content] of [[-1,'이전 배너','‹'],[1,'다음 배너','›']]){const button=document.createElement('button');button.type='button';button.className='bdb-arrow '+(direction<0?'bdb-prev':'bdb-next');button.textContent=content;button.setAttribute('aria-label',label);button.hidden=slides.length<2;button.addEventListener('click',()=>show(active+direction,true));hero.append(button);}
    const controls=document.createElement('div');controls.className='bdb-controls';const dots=document.createElement('div');dots.className='bdb-dots';dots.setAttribute('role','group');dots.setAttribute('aria-label','배너 선택');
    slides.forEach((slide,index)=>{const button=document.createElement('button');button.type='button';button.dataset.bdbIndex=index;button.setAttribute('aria-label',`${index+1}번 배너 · ${slide.title}`);button.addEventListener('click',()=>show(index,true));dots.append(button);});
    const counter=document.createElement('span');counter.className='bdb-counter';const pause=document.createElement('button');pause.type='button';pause.className='bdb-pause';pause.hidden=slides.length<2;const syncPause=()=>{pause.textContent=paused?'재생':'일시정지';pause.setAttribute('aria-label',paused?'배너 자동 넘김 재생':'배너 자동 넘김 일시정지');pause.setAttribute('aria-pressed',String(paused));};syncPause();pause.addEventListener('click',()=>{paused=!paused;syncPause();play();});
    const status=document.createElement('span');status.setAttribute('role','status');status.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';controls.append(dots,counter,pause,status);hero.append(controls);show(0);play();
  }
  async function read(){const snapshot=await getDoc(setting);const raw=snapshot.exists()?snapshot.data().slides:defaultBoardBanners;return {raw,items:validateBoardBanners(raw)};}
  async function start(){
    if(started||!media.matches)return;started=true;
    const page=document.querySelector('.board-page');if(!page)return;
    hero=document.createElement('section');hero.className='board-desktop-banner';hero.setAttribute('aria-label','헬스보이짐 수내점 PC 게시판 배너');hero.setAttribute('aria-roledescription','캐러셀');page.before(hero);
    hero.addEventListener('mouseenter',()=>{hover=true;stop();});hero.addEventListener('mouseleave',()=>{hover=false;play();});hero.addEventListener('focusin',stop);hero.addEventListener('focusout',()=>queueMicrotask(play));hero.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();show(active+(event.key==='ArrowRight'?1:-1),true);}});
    render(defaultBoardBanners);
    try{render((await read()).items);}catch(error){console.warn('PC 게시판 배너를 불러오지 못했습니다.',error);}
    const auth=await authReady;if(!auth.verifiedAdmin)return;
    adminRow=document.createElement('div');adminRow.className='board-banner-admin';adminRow.hidden=!media.matches;const hint=document.createElement('span');hint.textContent='PC 전용 · 모바일에는 표시되지 않습니다';const open=document.createElement('button');open.type='button';open.textContent='PC 배너 관리 · 사진 업로드';open.setAttribute('aria-haspopup','dialog');adminRow.append(hint,open);hero.after(adminRow);
    open.addEventListener('click',async()=>{
      open.disabled=true;try{
        const latest=await read();
        if(!manager){const {createBoardBannerManager}=await import('./board-banner-manager.js?v=feature12');manager=createBoardBannerManager({save:async(items,baseline)=>{
          const validated=validateBoardBanners(items);
          await runTransaction(db,async transaction=>{const snapshot=await transaction.get(setting);const current=snapshot.exists()?snapshot.data().slides:defaultBoardBanners;if(fingerprint(current)!==fingerprint(baseline))throw Error('다른 창에서 배너가 변경됐어요. 닫고 다시 열어 주세요.');transaction.set(setting,{slides:validated,updatedAt:serverTimestamp()},{merge:true});});render(validated);
        },onClose:play});}
        manager.show(latest.items,latest.raw);stop();syncVideos();
      }catch(error){alert(`배너 관리를 열지 못했어요. ${error.message}`);}finally{open.disabled=false;}
    });
  }
  media.addEventListener('change',()=>{
    if(!media.matches){manager?.close();stop();syncVideos();document.body.classList.remove('has-desktop-board-banner');if(hero)hero.hidden=true;if(adminRow)adminRow.hidden=true;}
    else{if(!started)void start();else{hero.hidden=!slides.length;if(adminRow)adminRow.hidden=false;document.body.classList.toggle('has-desktop-board-banner',slides.length>0);play();}}
  });document.addEventListener('visibilitychange',play);void start();
}

