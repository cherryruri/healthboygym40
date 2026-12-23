export function arrangeMenu(items) {
  const copy = items.map(item => ({...item}));
  const roots = copy.filter(item => !item.parentId || !copy.some(parent => parent.id === item.parentId && !parent.parentId && parent.id !== 'all' && !parent.id.startsWith('divider_')));
  const rootIds = new Set(roots.map(item => item.id));
  roots.forEach(item => {delete item.parentId;});
  return roots.flatMap(item => [item, ...copy.filter(child => child.parentId === item.id && !rootIds.has(child.id))]);
}
export function moveMenu(items, id, targetId, before) {
  const rows = arrangeMenu(items), source = rows.find(item => item.id === id), target = rows.find(item => item.id === targetId);
  if (!source || !target || id === targetId || target.parentId === id) return rows;
  const block = rows.filter(item => item.id === id || item.parentId === id);
  const rest = rows.filter(item => !block.includes(item));
  // Children stay in their current group when dragged; use the parent selector to move groups.
  if (source.parentId) {
    if (target.parentId !== source.parentId) return rows;
  } else {
    const root = target.parentId ? rest.find(item => item.id === target.parentId) : target;
    targetId = root.id;
  }
  let at = rest.findIndex(item => item.id === targetId);
  if (!before) {
    at++;
    if (!source.parentId) while (rest[at]?.parentId === targetId) at++;
  }
  rest.splice(at, 0, ...block);
  return arrangeMenu(rest);
}
