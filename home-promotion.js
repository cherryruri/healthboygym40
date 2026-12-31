import {promotionHasAction,createPromotionResultViewer} from './promotion-actions.js?v=gift1';
import { authReady } from "./firebase-index.js?v=verified-admin-menu";
import { recordTraffic, todayInSeoul } from "./site-traffic.js?v=verified-admin-menu";

import { loadPromotions } from "./promotions.js?v=gift1";

(async () => {
  const hero = document.querySelector('#hbChapter1');
  const popup = document.querySelector('#homePromotion');
  const storageKey = card => 'hbg-' + (card.dataset.promotion === 'pilates' ? 'pilates-trial' : card.dataset.promotion) + '-dismissed';
  const promotions = await loadPromotions({activeOnly:true}).catch(error => {
    console.warn('Unable to load homepage promotions', error);
    return [];
  });
  const cardSettings=new WeakMap();
  let resultViewer;
  const promotionCards = promotions.filter(item => !item.archived && promotionHasAction(item)).map(item => {
    const card = document.createElement('article');
    card.className = 'home-promotion-card';
    card.dataset.promotion = item.id;
    card.hidden = true;
    const tag=item.action?.type==='image'?'button':'a';
    card.innerHTML = '<div class="home-promotion-panel"><'+tag+' class="home-promotion-art"'+(tag==='button'?' type="button"':'')+'><img></'+tag+'>' +
      '<div class="home-promotion-actions"><button type="button" value="close">닫기</button>' +
      '<'+tag+' class="home-promotion-action"'+(tag==='button'?' type="button"':'')+'>지금 바로 예약하기 <span aria-hidden="true">›</span></'+tag+'></div></div>' +
      '<div class="home-promotion-dismiss"><button type="button" value="dismiss" aria-pressed="false">' +
      '<span aria-hidden="true">✓</span> 오늘 하루 다시 보지 않기</button></div>';
    cardSettings.set(card,item);
    const panel = card.firstElementChild;
    if (['pilates', 'exam'].includes(item.theme)) panel.classList.add('home-promotion-' + item.theme);
    const image = card.querySelector('img');
    image.dataset.src = item.image;
    image.alt = item.title;
    const actionLink = card.querySelector('.home-promotion-action');
    if(tag==='a')actionLink.href = item.url;
    actionLink.firstChild.textContent = item.buttonLabel + ' ';
    const imageLink = card.querySelector('.home-promotion-art');
    if(tag==='a')imageLink.href = item.url;
    imageLink.setAttribute('aria-label', item.title + ' · ' + item.buttonLabel);
    popup.append(card);
    return card;
  });
  const pageUrl = new URL(location.href);
  if (pageUrl.searchParams.get('showPromotions') === '1') {
    try { promotionCards.forEach(card => localStorage.removeItem(storageKey(card))); } catch {}
    pageUrl.searchParams.delete('showPromotions');
    history.replaceState(history.state, '', pageUrl);
  }
  const { isAdmin } = await authReady;
  const cards = promotionCards.filter(card => {
    if (isAdmin) return true;
    try { return localStorage.getItem(storageKey(card)) !== todayInSeoul(); }
    catch { return true; }
  });
  if (!cards.length) return;

  let remaining = [];
  const mobileScreen = matchMedia('(max-width: 768px)');
  function showNext() {
    const next = remaining[0];
    if (!next) {
      if (popup.open) popup.close();
      return;
    }
    cards.forEach(card => { card.hidden = true; });
    const visible = remaining.slice(0, mobileScreen.matches ? 1 : 3);
    visible.forEach(card => { card.hidden = false; });
    popup.dataset.visibleCount = String(visible.length);
    if (!popup.open) popup.showModal();
    next.querySelector('button[value="close"]').focus();
    popup.scrollTop = 0;
  }

  function closeCard(card) {
    if (card.hidden || !remaining.includes(card)) return;
    card.hidden = true;
    remaining.splice(remaining.indexOf(card), 1);
    showNext();
  }
  popup.addEventListener('cancel', event => {
    event.preventDefault();
    if (remaining[0]) closeCard(remaining[0]);
  });
  mobileScreen.addEventListener('change', () => {
    if (popup.open) showNext();
  });

  const artwork = cards.map(card => card.querySelector('img'));
  let heroVisible = false;
  const observer = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
    showWhenReady();
  }, { threshold: 0.5 });
  const loader = new MutationObserver(showWhenReady);

  let revealTimer;
  function canReveal() {
    return !popup.open && heroVisible && document.body.classList.contains('loaded') &&
      !document.body.classList.contains('menu-open') && !document.hidden &&
      artwork.every(image => image.complete);
  }

  function showWhenReady() {
    if (!canReveal()) {
      clearTimeout(revealTimer);
      revealTimer = undefined;
      return;
    }
    revealTimer ??= setTimeout(revealPopup, 650);
  }

  function revealPopup() {
    revealTimer = undefined;
    if (!canReveal()) return;
    remaining = cards.filter((card, index) => artwork[index].naturalWidth > 0);
    observer.disconnect();
    loader.disconnect();
    document.removeEventListener('visibilitychange', showWhenReady);
    showNext();
  }

  cards.forEach(card => {
    card.querySelector('button[value="close"]').addEventListener('click', () => closeCard(card));
    const item=cardSettings.get(card);
    card.querySelectorAll('.home-promotion-art,.home-promotion-action').forEach(link => {
    link.addEventListener('click', async event => {
      if(item.action?.type==='image'){event.preventDefault();if(!isAdmin)void recordTraffic(card.dataset.promotion);resultViewer ||= createPromotionResultViewer();resultViewer.show(item.action,link);return;}
      if (isAdmin) return;
      const kind = card.dataset.promotion;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        void recordTraffic(kind);
        return;
      }
      event.preventDefault();
      await Promise.race([recordTraffic(kind), new Promise(resolve => setTimeout(resolve, 400))]);
      location.assign(link.href);
    });
    link.addEventListener('auxclick', event => {
      if (!isAdmin && event.button === 1) void recordTraffic(card.dataset.promotion);
    });
    });
    const dismiss = card.querySelector('button[value="dismiss"]');
    dismiss.addEventListener('click', () => {
      if (dismiss.getAttribute('aria-pressed') !== 'true') {
        dismiss.setAttribute('aria-pressed', 'true');
        return;
      }
      if (!isAdmin) {
        try { localStorage.setItem(storageKey(card), todayInSeoul()); } catch {}
      }
      closeCard(card);
    });
  });
  document.addEventListener('visibilitychange', showWhenReady);
  observer.observe(hero);
  loader.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  artwork.forEach(image => {
    image.addEventListener('load', showWhenReady, { once: true });
    image.addEventListener('error', showWhenReady, { once: true });
    image.src = image.dataset.src;
  });
})();
