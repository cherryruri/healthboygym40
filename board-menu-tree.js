export function arrangeMenu(items) {
  const copy=items.map(item=>({...item}));
  const roots=copy.filter(item=>!item.parentId||!copy.some(parent=>parent.id===item.parentId&&!parent.parentId&&parent.id!=='all'&&!parent.id.startsWith('divider_')));
  const rootIds=new Set(roots.map(item=>item.id));roots.forEach(item=>{delete item.parentId;});
  return roots.flatMap(item=>[item,...copy.filter(child=>child.parentId===item.id&&!rootIds.has(child.id))]);
}
export function moveMenu(items,id,targetId,before,placement='') {
  const rows=arrangeMenu(items),source=rows.find(item=>item.id===id),target=rows.find(item=>item.id===targetId);
  if(!source||!target||id===targetId||target.parentId===id)return rows;
  const block=rows.filter(item=>item.id===id||item.parentId===id),rest=rows.filter(item=>!block.includes(item));
  if(placement==='inside') {
    if(block.length>1||source.id==='all'||target.id==='all'||target.parentId||target.archived||target.id.startsWith('divider_'))return rows;
    source.parentId=target.id;let at=rest.indexOf(target)+1;while(rest[at]?.parentId===target.id)at++;
    rest.splice(at,0,...block);return arrangeMenu(rest);
  }
  // Root groups move with their children. A leaf can be dropped between other children.
  const nested=target.parentId&&placement!=='outside'&&block.length===1&&source.id!=='all';
  if(nested)source.parentId=target.parentId;
  else if(source.parentId===target.id&&placement!=='outside'&&!before)source.parentId=target.id;
  else {delete source.parentId;if(target.parentId)targetId=target.parentId;}
  let at=rest.findIndex(item=>item.id===targetId);
  if(!before){at++;if(!source.parentId)while(rest[at]?.parentId===targetId)at++;}
  rest.splice(at,0,...block);return arrangeMenu(rest);
}
