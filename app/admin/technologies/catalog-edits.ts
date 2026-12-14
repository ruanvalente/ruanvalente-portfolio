export function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (
    index < 0 ||
    index >= items.length ||
    target < 0 ||
    target >= items.length
  )
    return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function catalogId(name: string, occupied: string[]) {
  const base =
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 56)
      .replace(/^-|-$/g, "") || "item";
  const known = new Set(occupied);
  let id = base;
  for (let suffix = 2; known.has(id); suffix++) id = `${base}-${suffix}`;
  return id;
}
