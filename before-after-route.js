// Keep existing bookmarks and older menu links connected to the dedicated board.
(() => {
  const params=new URLSearchParams(location.search);
  if(params.get('feed')!=='before_after'&&params.get('category')!=='before_after')return;
  const target=new URL('before-after.html',location.href);
  target.search=location.search;target.hash=location.hash;
  ['board','feed','category'].forEach(key=>target.searchParams.delete(key));
  location.replace(target.href);
})();
