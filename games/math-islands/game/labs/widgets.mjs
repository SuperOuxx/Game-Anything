export const row = (body,cls='') => `<div class="lab-row ${cls}">${body}</div>`;
export const label = title => `<div class="lab-label">${title}</div>`;
export const caption = content => `<p class="lab-caption">${content}</p>`;
export const notice = content => content ? `<p class="lab-notice" role="status">${content}</p>` : '';
export const badge = content => `<span class="lab-badge">${content}</span>`;
export const cells = (n,html,cls='') => `<div class="lab-grid ${cls}" style="--n:${n}">${html}</div>`;
export const paper = content => `<div class="lab-paper">${content}</div>`;
export const readout = content => `<div class="lab-readout">${content}</div>`;

export function toolkit({t,c,v,solved},readOnly=false) {
  const locked = readOnly || solved;
  const moves = new Set(locked ? [] : t.model.moves(v,c));
  const action = op => moves.has(op) ? `data-ga-action="lab-${op}"` : '';
  const b = (op,body,on=false,cls='',aria='',style='') =>
    `<button type="button" ${action(op)} ${moves.has(op) ? '' : 'disabled'} class="lab-key ${on ? 'is-on' : ''} ${cls}" ${aria ? `aria-label="${aria}"` : ''}
      ${on === null ? '' : `aria-pressed="${!!on}"`} ${style ? `style="${style}"` : ''}>${body}</button>`;
  const tabs = (key,items,selected,cls='') => row(items.map((item,i) =>
    b(`${key}-${i}`,item,i === selected)).join(''),'lab-tabs '+cls);
  const slider = (name,value,min,max,title,reading,cls='') => `<label class="lab-slider ${cls}">
    <span>${title}<b>${reading}</b></span>
    <input type="range" data-lab-slider="${name}" aria-label="${title}" aria-valuetext="${reading}"
      min="${min}" max="${max}" step="1" value="${value}" ${locked ? 'disabled':''}></label>`;
  return {b,action,tabs,slider,locked};
}

export const toggleButton = (op,body,kind='secondary') =>
  `<button class="${kind}" data-ga-action="${op}">${body}</button>`;
export const navigate = (key,title,cls='text-button') => toggleButton(`explore-${key}`,title,cls);
export const mailIcon = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="m3 7 9 7 9-7M3 18l6-6m12 6-6-6"/></svg>`;
