export function starsFor(used: number, cap: number, th: { tres: number; dos: number }): 1 | 2 | 3 {
  const r = cap > 0 ? used / cap : 1;
  return r <= th.tres ? 3 : r <= th.dos ? 2 : 1;
}
