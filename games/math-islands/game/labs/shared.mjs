export const series = n => Array.from({length: n}, (_, i) => i);
export const codes = (prefix, n, first = 0) => series(n).map(i => `${prefix}-${i + first}`);
export const sum = ns => ns.reduce((a, b) => a + b, 0);
export const blank = n => Array(n).fill(0);
export const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const toggle = (a, x) => a.includes(x) ? a.filter(i => i !== x) : [...a, x];
export const number = n => Number(n.toFixed(3));
export const part = code => Number(code.slice(code.indexOf('-')+1));
export const pairs = n => series(n).flatMap(i => series(i).map(j => [j, i]));
export const letters = '甲乙丙丁戊己庚辛';
export const names = list => list.map(i => letters[i]).join(' → ');
export const distinct = list => new Set(list).size === list.length;
export const eqSet = (list, required) =>
  list.length === required.length && distinct(list) && required.every(x => list.includes(x));
export function choice(v, op) {
  v[op.slice(0,op.indexOf('-'))] = part(op);
}
