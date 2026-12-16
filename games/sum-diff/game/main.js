// View for 刚刚好. The rules only hold numbers and progress; this file turns them into
// a quiet paper worksheet: a split bar to drag, bars to compare, and a few number blanks.
(async function () {
  let t = await window.GAI18n;
  const K = window.GAKernel(window.GAME_RULES);
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);

  const board = $('board');
  const app = $('app');
  const stageEl = $('stage');
  const dotsEl = $('dots');
  const tipEl = $('tip');
  const feedbackEl = $('feedback');
  const resultEl = $('result');
  const reviewEl = $('review');
  const toastEl = $('toast');
  const langBtn = $('lang');
  const backBtn = $('back');

  let seed = Number(params.get('seed')) || 1;
  let toastTimer = 0;
  let resultFocused = false;

  const ui = { level: -1, phase: 0, split: 0, values: {}, showHint: false, msg: null, eqOp: '', eqResult: '', remain: '' };
  let dragState = null;
  const status = () => K.api.status();
  const current = () => K.S.levels[K.S.level];
  const unitOf = (lv) => t(lv.unit);
  const number = (value) => {
    if (value === '' || value == null) return null;
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 ? n : null;
  };
  const normalizeOp = (value) => {
    const raw = String(value ?? '').trim();
    if (['+', '＋'].includes(raw)) return '+';
    if (['-', '−', '－', '—'].includes(raw)) return '−';
    if (['×', 'x', 'X', '*', '＊'].includes(raw)) return '×';
    if (['÷', '/', '／', '➗'].includes(raw)) return '÷';
    return '';
  };

  function initLevel(lv) {
    ui.level = lv.index;
    ui.phase = 0;
    ui.values = {};
    ui.showHint = false;
    ui.msg = null;
    ui.split = Math.floor(lv.sum / 2);
    ui.eqOp = '';
    ui.eqResult = '';
    ui.remain = '';
  }

  function say(key, vars = {}, tone = 'note') {
    ui.msg = { key, vars, tone };
    renderFeedback();
  }

  function renderFeedback() {
    const text = ui.msg ? t(ui.msg.key, ui.msg.vars) : '';
    const tone = ui.msg?.tone || '';
    const inline = document.querySelector('[data-eq-feedback]');
    if (inline) {
      inline.textContent = text;
      inline.className = 'eq-feedback' + (tone ? ` ${tone}` : '');
      feedbackEl.textContent = '';
      feedbackEl.className = 'feedback';
      return;
    }
    feedbackEl.className = 'feedback';
    feedbackEl.textContent = text;
    if (tone) feedbackEl.classList.add(tone);
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastEl.hidden = true; }, 220);
    }, 1100);
  }

  function submitPair(big, small, lv) {
    if (big == null || small == null) { say('feedback.needAll'); return; }
    if (big + small !== lv.sum) {
      say('feedback.sum', { sum: lv.sum, unit: unitOf(lv) });
      return;
    }
    const id = `submit-${big}-${small}`;
    const offered = K.api.legalActions().some((action) => action.id === id);
    if (!offered) {
      if (big === lv.sum - lv.diff) say('feedback.k1');
      else if (big === Math.floor(lv.sum / 2) + lv.diff) say('feedback.k2');
      else if (big < small) say(lv.mode === 'drag' ? 'feedback.direction' : 'feedback.order');
      else say('feedback.diff', { diff: lv.diff, unit: unitOf(lv) });
      return;
    }
    K.api.step(id);
    if (K.S.last && K.S.last.kind === 'wrong') {
      if (big === lv.sum - lv.diff) say('feedback.k1');
      else if (big === Math.floor(lv.sum / 2) + lv.diff) say('feedback.k2');
      else if (big < small) say(lv.mode === 'drag' ? 'feedback.direction' : 'feedback.order');
      else say('feedback.diff', { diff: lv.diff, unit: unitOf(lv) });
      return;
    }
    if (K.api.status() === 'won') return;
    ui.msg = null;
    toast(t('feedback.correct'));
  }
  function render() {
    if (!K.S) return;
    const S = K.S;
    const done = status() === 'won';
    const flowState = document.documentElement.dataset.gaState;
    const playing = flowState === 'playing';
    app.hidden = !playing;
    resultEl.hidden = !done;
    board.hidden = !playing;
    if (done) {
      board.replaceChildren();
      feedbackEl.textContent = '';
      feedbackEl.className = 'feedback';
      tipEl.textContent = '';
      clearTimeout(toastTimer);
      toastEl.classList.remove('show');
      toastEl.hidden = true;
      renderResult(S);
      return;
    }
    const lv = S.levels[S.level];
    if (!lv) return;
    if (ui.level !== lv.index) initLevel(lv);

    const canBack = canGoBack(lv);
    backBtn.disabled = !canBack;
    backBtn.title = canBack ? '' : t('back.first');
    backBtn.setAttribute('aria-label', canBack ? t('back.label') : t('back.first'));

    stageEl.textContent = t('stage.progress', { n: lv.index + 1, total: S.total });
    renderDots(S, lv);
    board.innerHTML = boardHTML(lv);
    renderFeedback();
    tipEl.textContent = t(`tip.${lv.mode}`);
    document.title = t('title');
  }

  function renderDots(S, lv) {
    const items = S.levels.map((level, index) => {
      const li = document.createElement('li');
      li.title = t('progress.dot', { n: index + 1 });
      if (index < S.solved) li.className = 'done';
      else if (index === lv.index) li.className = 'now';
      return li;
    });
    dotsEl.replaceChildren(...items);
  }

  function renderResult(S) {
    stageEl.textContent = t('stage.progress', { n: S.total, total: S.total });
    renderDots(S, { index: S.total });
    reviewEl.innerHTML = S.levels.map((lv, index) => `
      <li>
        <span class="index">${index + 1}</span>
        <span>${t('result.line', { sum: lv.sum, diff: lv.diff, big: lv.big, small: lv.small })}</span>
      </li>`).join('');
    if (!resultFocused) {
      resultFocused = true;
      requestAnimationFrame(() => $('again').focus({ preventScroll: true }));
    }
  }

  function boardHTML(lv) {
    if (lv.mode === 'drag') return dragHTML(lv);
    if (lv.mode === 'guided') return guidedHTML(lv);
    if (lv.mode === 'fade') return fadeHTML(lv);
    if (lv.mode === 'formula') return formulaHTML(lv);
    return wordHTML(lv);
  }

  // ------------------------------------------------------------- drag board

  function dragHTML(lv) {
    const unit = unitOf(lv);
    const left = ui.split;
    const right = lv.sum - left;
    const gap = Math.abs(left - right);
    const pct = (left / lv.sum) * 100;
    const readout = left >= right
      ? t('drag.readout', { a: left, b: right, gap, unit })
      : t('drag.readoutNeg', { a: left, b: right, gap, unit });
    return `
      <p class="problem">${t(`problem.${lv.ctx}`, { sum: lv.sum, diff: lv.diff })}</p>
      <p class="mode-hint">${t('hint.drag', { diff: lv.diff, unit })}</p>
      <div class="split-wrap">
        <div class="split" style="--ratio:${pct}%">
          <div class="seg a" id="seg-a" style="width:${pct}%"><span>${left}</span></div>
          <div class="seg b" id="seg-b" style="width:${100 - pct}%"><span>${right}</span></div>
          <div class="divider"></div>
          <input id="split-range" type="range" min="0" max="${lv.sum}" step="1" value="${left}"
                 aria-label="${t('drag.slider')}" aria-valuetext="${readout}" />
        </div>
        <div class="split-legend">
          <span>${t('label.a')}</span>
          <span>${t('label.b')}</span>
        </div>
        <p class="lead" id="split-readout">${readout}</p>
      </div>
      <div class="row-actions">
        <button class="btn primary" type="button" data-act="confirm-split">${t('action.confirm')}</button>
      </div>`;
  }

  function updateSplit(lv) {
    const left = ui.split;
    const right = lv.sum - left;
    const gap = Math.abs(left - right);
    const pct = (left / lv.sum) * 100;
    const split = document.querySelector('.split');
    const segA = $('seg-a');
    const segB = $('seg-b');
    if (!split || !segA || !segB) return;
    split.style.setProperty('--ratio', `${pct}%`);
    segA.style.width = `${pct}%`;
    segB.style.width = `${100 - pct}%`;
    segA.querySelector('span').textContent = String(left);
    segB.querySelector('span').textContent = String(right);
    const range = $('split-range');
    const readout = left >= right
      ? t('drag.readout', { a: left, b: right, gap, unit: unitOf(lv) })
      : t('drag.readoutNeg', { a: left, b: right, gap, unit: unitOf(lv) });
    if (range) range.setAttribute('aria-valuetext', readout);
    $('split-readout').textContent = readout;
    ui.msg = null;
    renderFeedback();
  }

  // ----------------------------------------------------------- guided board

  function compareHTML(lv, { phase = 0, note = true } = {}) {
    const scale = lv.big;
    const smallPct = (lv.small / scale) * 100;
    const diffPct = (lv.diff / scale) * 100;
    const aPct = phase === 0 || phase === 3 ? 100 : smallPct;
    const showExtra = phase === 0 || phase === 3;
    return `
      <div class="compare">
        <div class="compare-row">
          <span class="who">${t('label.a')}</span>
          <div class="track">
            <div class="fill a" style="width:${aPct}%"></div>
            ${showExtra ? `<div class="extra" style="left:${smallPct}%;width:${diffPct}%"><span>${t('guided.extra', { diff: lv.diff })}</span></div>` : ''}
          </div>
        </div>
        <div class="compare-row">
          <span class="who">${t('label.b')}</span>
          <div class="track">
            <div class="fill b" style="width:${smallPct}%"></div>
          </div>
        </div>
        ${note ? `<p class="compare-note">${t('guided.total', { sum: lv.sum, diff: lv.diff, unit: unitOf(lv) })}
          ${phase === 1 || phase === 2 ? `<span class="chip">${t('guided.storage', { diff: lv.diff, unit: unitOf(lv) })}</span>` : ''}
        </p>` : ''}
      </div>`;
  }

  // ----------------------------------------------------------- guided board

  function guidedEquation(lv) {
    if (ui.phase === 2) {
      return { left: lv.sum, right: lv.diff, result: lv.sum - lv.diff, op: '−', resultFixed: true, hint: 'eq.hint.take', prompt: 'guided.eqTake' };
    }
    if (ui.phase === 3) {
      return { left: lv.sum - lv.diff, right: 2, result: lv.small, op: '÷', hint: 'eq.hint.split', prompt: 'guided.eqSplit' };
    }
    if (ui.phase === 5) {
      return { left: lv.small, right: lv.diff, result: lv.big, op: '+', hint: 'eq.hint.restore', prompt: 'guided.eqRestore' };
    }
    return null;
  }

  function completedEquations(lv) {
    const done = [];
    if (ui.phase >= 3) done.push({ left: lv.sum, right: lv.diff, result: lv.sum - lv.diff, op: '−' });
    if (ui.phase >= 4) done.push({ left: lv.sum - lv.diff, right: 2, result: lv.small, op: '÷' });
    if (ui.phase >= 6) done.push({ left: lv.small, right: lv.diff, result: lv.big, op: '+' });
    return done;
  }

  function equationLine(eq) {
    return `<p class="eq done"><span class="num">${eq.left}</span> <b>${eq.op}</b> <span class="num">${eq.right}</span> <span class="op">=</span> <b>${eq.result}</b></p>`;
  }

  function activeEquationHTML(lv, eq) {
    const result = eq.resultFixed
      ? `<b>${eq.result}</b>`
      : `<input id="eq-result" data-eq-result type="text" inputmode="numeric" maxlength="3"
               value="${ui.eqResult || ''}" aria-label="${t('guided.resultLabel')}" placeholder="${t('guided.resultPlaceholder')}" />`;
    return `
      <div class="eq-block">
        <p class="eq-prompt">${t(eq.prompt, { unit: unitOf(lv), rest: lv.sum - lv.diff })}</p>
        <div class="eq active">
          <span class="num">${eq.left}</span>
          <input id="eq-op" data-eq-op class="op-input" type="text" maxlength="2" autocomplete="off" autocapitalize="off" spellcheck="false"
                 value="${ui.eqOp || ''}" aria-label="${t('guided.opLabel')}" placeholder="${t('guided.opPlaceholder')}" />
          <span class="num">${eq.right}</span>
          <span class="op">=</span>
          ${result}
        </div>
        <div class="row-actions">
          <button class="btn primary" type="button" data-act="check-equation">${t('action.check')}</button>
        </div>
        <p class="eq-feedback" data-eq-feedback role="status"></p>
      </div>`;
  }

  function guidedHTML(lv) {
    const phase = ui.phase;
    const unit = unitOf(lv);
    const half = lv.small;
    const rest = lv.sum - lv.diff;
    const smallPct = (lv.small / lv.big) * 100;
    const diffPct = (lv.diff / lv.big) * 100;
    const aPct = phase === 0 || phase >= 5 ? 100 : smallPct;
    const taken = phase >= 1 && phase <= 4;
    const canRestore = phase === 4;
    const hintKey = ['guided.dragOut', 'guided.remainHint', 'guided.eqTakeHint', 'guided.splitHint', 'guided.readyBack', 'guided.restoredHint', 'guided.done'][phase];
    const hintVars = phase === 0 ? { diff: lv.diff, unit }
      : phase === 1 ? { unit }
        : phase === 4 ? { diff: lv.diff, unit }
          : phase === 5 ? { diff: lv.diff, unit }
            : phase >= 6 ? { big: lv.big, small: lv.small, unit } : {};
    const trayPiece = taken
      ? (canRestore
        ? `<button class="tray-piece drag-piece" type="button" data-drag="restore" aria-label="${t('action.putBack', { diff: lv.diff, unit })}">${t('guided.extra', { diff: lv.diff })}<span class="move-cue" aria-hidden="true">↑</span></button>`
        : `<span class="tray-piece">${t('guided.extra', { diff: lv.diff })}</span>`)
      : `<span class="tray-empty">${t(phase === 0 ? 'guided.trayEmpty' : 'guided.trayDone')}</span>`;
    const extra = phase === 0
      ? `<button class="extra drag-piece" type="button" data-drag="take" style="left:${smallPct}%;width:${diffPct}%"
                 aria-label="${t('action.dragOut', { diff: lv.diff, unit })}">${t('guided.extra', { diff: lv.diff })}<span class="move-cue" aria-hidden="true">↓</span></button>`
      : phase >= 5
        ? `<div class="extra" style="left:${smallPct}%;width:${diffPct}%">${t('guided.extra', { diff: lv.diff })}</div>`
        : '';
    const awaiting = phase === 4
      ? `<div class="awaiting" style="left:${smallPct}%;width:${diffPct}%">${t('guided.awaiting')}</div>`
      : '';
    const remain = phase >= 1 && phase <= 4
      ? `<div class="remain">
           <div class="remain-line">
             <span class="remain-label">${t('guided.remainLabel')}</span>
             ${phase === 1
               ? `<input id="remain-input" data-remain type="text" inputmode="numeric" maxlength="3"
                         value="${ui.remain || ''}" aria-label="${t('guided.remainLabel')}" />
                  <span>${unit}</span>
                  <button class="btn primary check-small" type="button" data-act="check-remain">${t('action.check')}</button>`
               : `<b>${rest}</b> <span>${unit}</span>`}
           </div>
           ${phase === 1 ? `<p class="eq-feedback" data-eq-feedback role="status"></p>` : ''}
         </div>`
      : '';
    const done = completedEquations(lv);
    const active = guidedEquation(lv);
    const equal = phase === 4 ? `<p class="equal-note" role="status">${t('guided.equal', { half, unit })}</p>` : '';
    const finish = phase === 6
      ? `<p class="final-note">${t('guided.verify', { sum: lv.sum, diff: lv.diff, big: lv.big, small: lv.small })}</p>
         <div class="row-actions">
           <button class="btn primary" type="button" data-act="finish-guided">${t('action.finish')}</button>
         </div>`
      : '';
    return `
      <p class="problem">${t(`problem.${lv.ctx}`, { sum: lv.sum, diff: lv.diff })}</p>
      <p class="mode-hint" aria-live="polite">${t(hintKey, hintVars)}</p>
      <div class="compare guided">
        <div class="compare-row">
          <span class="who">${t('label.a')}</span>
          <div class="track" id="track-a">
            <div class="fill a" style="width:${aPct}%"></div>
            ${extra}${awaiting}
          </div>
        </div>
        <div class="compare-row">
          <span class="who">${t('label.b')}</span>
          <div class="track"><div class="fill b" style="width:${smallPct}%"></div></div>
        </div>
        ${remain}
        <div class="tray ${canRestore ? 'tray-ready' : ''}" id="tray">
          <span class="tray-label">${t('guided.tray')}</span>
          ${trayPiece}
          ${canRestore ? `<span class="tray-hint">${t('guided.trayBack')}</span>` : ''}
        </div>
        <p class="compare-note">${t('guided.total', { sum: lv.sum, diff: lv.diff, unit })}</p>
      </div>
      ${equal}
      ${(done.length || active) ? `<div class="eqlist">${done.map(equationLine).join('')}${active ? activeEquationHTML(lv, active) : ''}</div>` : ''}
      ${finish}`;
  }

  // ------------------------------------------------------------- fade board

  function fadeHTML(lv) {
    const rest = lv.sum - lv.diff;
    const halfText = ui.values.half || '?';
    return `
      <p class="problem">${t(`problem.${lv.ctx}`, { sum: lv.sum, diff: lv.diff })}</p>
      <p class="mode-hint">${t('hint.fade')}</p>
      ${compareHTML(lv, { phase: 0 })}
      <div class="eqlist">
        <p class="eq">${t('fade.line1', { sum: lv.sum, diff: lv.diff, rest })}</p>
        <p class="eq">${t('fade.askHalf', { rest })}
          <input id="f-half" data-field="half" type="text" inputmode="numeric" maxlength="3"
                 value="${ui.values.half || ''}" aria-label="${t('fade.askHalf', { rest })}" />
        </p>
        <p class="eq"><span id="half-slot" class="slot">${halfText}</span>
          <span class="op">+</span> ${lv.diff} <span class="op">=</span>
          <input id="f-big" data-field="big" type="text" inputmode="numeric" maxlength="3"
                 value="${ui.values.big || ''}" aria-label="${t('fade.askBig', { diff: lv.diff })}" />
        </p>
      </div>
      <div class="row-actions">
        <button class="btn primary" type="button" data-act="check-fade">${t('action.check')}</button>
      </div>`;
  }

  // ---------------------------------------------------------- formula board

  function formulaHTML(lv) {
    return `
      <p class="problem">${t(`problem.${lv.ctx}`, { sum: lv.sum, diff: lv.diff })}</p>
      <p class="mode-hint">${t('hint.formula')}</p>
      ${compareHTML(lv, { phase: 0 })}
      <div class="eqlist">
        <p class="formula-line"><span>${t('formula.big', { sum: lv.sum, diff: lv.diff })}</span>
          <span class="op">=</span>
          <input id="g-big" data-field="big" type="text" inputmode="numeric" maxlength="3"
                 value="${ui.values.big || ''}" aria-label="${t('label.a')}" />
        </p>
        <p class="formula-line"><span>${t('formula.small', { sum: lv.sum, diff: lv.diff })}</span>
          <span class="op">=</span>
          <input id="g-small" data-field="small" type="text" inputmode="numeric" maxlength="3"
                 value="${ui.values.small || ''}" aria-label="${t('label.b')}" />
        </p>
      </div>
      <div class="row-actions">
        <button class="btn primary" type="button" data-act="check-formula">${t('action.check')}</button>
      </div>`;
  }

  // ------------------------------------------------------------- word board

  function wordHTML(lv) {
    const unit = unitOf(lv);
    return `
      <p class="problem">${t(`problem.${lv.ctx}`, { sum: lv.sum, diff: lv.diff })}</p>
      <p class="mode-hint">${t('hint.word')}</p>
      ${ui.showHint ? `
        ${compareHTML(lv, { phase: 0 })}
        <div class="hint-box">
          <p>${t('hint.formula1')}</p>
          <p>${t('hint.formula2')}</p>
        </div>` : ''}
      <div class="field-row">
        <label for="w-big">${t('label.a')}</label>
        <input id="w-big" data-field="big" type="text" inputmode="numeric" maxlength="3"
               value="${ui.values.big || ''}" aria-label="${t('label.a')}" />
        <span>${unit}</span>
      </div>
      <div class="field-row">
        <label for="w-small">${t('label.b')}</label>
        <input id="w-small" data-field="small" type="text" inputmode="numeric" maxlength="3"
               value="${ui.values.small || ''}" aria-label="${t('label.b')}" />
        <span>${unit}</span>
      </div>
      <div class="row-actions">
        <button class="btn ghost" type="button" data-act="toggle-hint">${ui.showHint ? t('action.hintHide') : t('action.hint')}</button>
        <button class="btn primary" type="button" data-act="check-word">${t('action.check')}</button>
      </div>`;
  }

  // ----------------------------------------------------------------- input

  function confirmSplit(lv) {
    const left = ui.split;
    const right = lv.sum - left;
    if (left - right === lv.diff) { submitPair(left, right, lv); return; }
    if (right - left === lv.diff) { say('feedback.direction'); return; }
    say('feedback.dragOff', { gap: Math.abs(left - right), diff: lv.diff, unit: unitOf(lv) });
  }

  function checkFade(lv) {
    const half = number(ui.values.half);
    const big = number(ui.values.big);
    if (half == null || big == null) { say('feedback.needAll'); return; }
    if (half !== lv.small) { say('feedback.half'); return; }
    if (big !== lv.big) { say('feedback.big', { diff: lv.diff }); return; }
    submitPair(big, half, lv);
  }

  function checkTwo(lv) {
    const big = number(ui.values.big);
    const small = number(ui.values.small);
    if (big == null || small == null) { say('feedback.needAll'); return; }
    if (big + small !== lv.sum) {
      say('feedback.sum', { sum: lv.sum, unit: unitOf(lv) });
      return;
    }
    submitPair(big, small, lv);
  }

  function checkGuidedEquation(lv) {
    const eq = guidedEquation(lv);
    if (!eq) return;
    const op = normalizeOp(ui.eqOp);
    const result = number(ui.eqResult);
    if (!op) { say('eq.pickOp'); return; }
    if (op !== eq.op) { say(eq.hint); return; }
    if (!eq.resultFixed) {
      if (result == null) { say('eq.fillResult'); return; }
      if (result !== eq.result) { say('eq.retry'); return; }
    }
    ui.phase += 1;
    ui.eqOp = '';
    ui.eqResult = '';
    ui.msg = null;
    render();
    document.getElementById('eq-op')?.focus();
  }

  function checkRemain(lv) {
    if (ui.phase !== 1) return;
    const value = number(ui.remain);
    if (value == null) { say('remain.fill'); return; }
    if (value !== lv.sum - lv.diff) { say('remain.retry'); return; }
    ui.phase = 2;
    ui.remain = '';
    ui.msg = null;
    render();
    document.getElementById('eq-op')?.focus();
  }

  function takeOut() {
    if (!current() || ui.phase !== 0) return;
    ui.phase = 1;
    ui.eqOp = '';
    ui.eqResult = '';
    ui.remain = '';
    ui.msg = null;
    dragState = null;
    render();
  }

  function restore() {
    if (!current() || ui.phase !== 4) return;
    ui.phase = 5;
    ui.eqOp = '';
    ui.eqResult = '';
    ui.msg = null;
    dragState = null;
    render();
    document.getElementById('eq-op')?.focus();
  }

  function beginPieceDrag(event, piece) {
    if (dragState) return;
    const mode = piece.dataset.drag;
    if (mode === 'take' && ui.phase !== 0) return;
    if (mode === 'restore' && ui.phase !== 4) return;
    const lv = current();
    if (!lv) return;
    const target = mode === 'take' ? document.getElementById('tray') : document.getElementById('track-a');
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = t('guided.extra', { diff: lv.diff });
    ghost.style.left = `${event.clientX}px`;
    ghost.style.top = `${event.clientY}px`;
    document.body.append(ghost);
    piece.classList.add('dragging');
    const startX = event.clientX;
    const startY = event.clientY;
    let moved = false;
    const controller = new AbortController();
    dragState = controller;

    const overTarget = (x, y) => {
      if (!target) return false;
      const rect = target.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    };
    const move = (moveEvent) => {
      if (Math.abs(moveEvent.clientX - startX) + Math.abs(moveEvent.clientY - startY) > 8) moved = true;
      ghost.style.left = `${moveEvent.clientX}px`;
      ghost.style.top = `${moveEvent.clientY}px`;
      target?.classList.toggle('drop-active', overTarget(moveEvent.clientX, moveEvent.clientY));
    };
    const finish = (upEvent) => {
      const over = overTarget(upEvent.clientX, upEvent.clientY);
      const tap = !moved;
      controller.abort();
      ghost.remove();
      target?.classList.remove('drop-active');
      piece.classList.remove('dragging');
      dragState = null;
      if (over || tap) {
        if (mode === 'take') takeOut();
        else restore();
      } else {
        render();
      }
    };
    const cancel = () => {
      controller.abort();
      ghost.remove();
      target?.classList.remove('drop-active');
      piece.classList.remove('dragging');
      dragState = null;
      render();
    };
    window.addEventListener('pointermove', move, { signal: controller.signal });
    window.addEventListener('pointerup', finish, { signal: controller.signal });
    window.addEventListener('pointercancel', cancel, { signal: controller.signal });
  }

  board.addEventListener('pointerdown', (event) => {
    const piece = event.target.closest('[data-drag]');
    if (!piece) return;
    event.preventDefault();
    beginPieceDrag(event, piece);
  });

  board.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]');
    if (!button) return;
    const lv = current();
    if (!lv) return;
    const act = button.dataset.act;
    if (act === 'confirm-split') confirmSplit(lv);
    else if (act === 'check-remain') checkRemain(lv);
    else if (act === 'check-equation') checkGuidedEquation(lv);
    else if (act === 'finish-guided') submitPair(lv.big, lv.small, lv);
    else if (act === 'check-fade') checkFade(lv);
    else if (act === 'check-formula') checkTwo(lv);
    else if (act === 'check-word') checkTwo(lv);
    else if (act === 'toggle-hint') { ui.showHint = !ui.showHint; ui.msg = null; render(); }
  });

  board.addEventListener('input', (event) => {
    const range = event.target.closest('#split-range');
    const lv = current();
    if (range && lv) {
      ui.split = Number(range.value);
      updateSplit(lv);
      return;
    }
    const remain = event.target.closest('[data-remain]');
    if (remain) {
      const digits = remain.value.replace(/\D+/g, '').slice(0, 3);
      remain.value = digits;
      ui.remain = digits;
      ui.msg = null;
      renderFeedback();
      return;
    }
    const eqOp = event.target.closest('[data-eq-op]');
    if (eqOp) {
      const raw = eqOp.value.replace(/[^+\-−－×xX*÷/／＋]/g, '').slice(0, 2);
      eqOp.value = raw;
      ui.eqOp = raw;
      ui.msg = null;
      renderFeedback();
      return;
    }
    const eqResult = event.target.closest('[data-eq-result]');
    if (eqResult) {
      const digits = eqResult.value.replace(/\D+/g, '').slice(0, 3);
      eqResult.value = digits;
      ui.eqResult = digits;
      ui.msg = null;
      renderFeedback();
      return;
    }
    const field = event.target.closest('[data-field]');
    if (field) {
      const digits = field.value.replace(/\D+/g, '').slice(0, 3);
      field.value = digits;
      ui.values[field.dataset.field] = digits;
      const slot = document.getElementById('half-slot');
      if (slot && field.dataset.field === 'half') slot.textContent = digits || '?';
    }
  });

  board.addEventListener('keydown', (event) => {
    const piece = event.target.closest('[data-drag]');
    if (piece && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (piece.dataset.drag === 'take') takeOut();
      else restore();
      return;
    }
    if (event.key !== 'Enter') return;
    const target = event.target;
    const lv = current();
    if (!lv) return;
    if (target.id === 'split-range') { event.preventDefault(); confirmSplit(lv); return; }
    if (target.matches?.('[data-remain]')) {
      event.preventDefault();
      checkRemain(lv);
      return;
    }
    if (target.matches?.('[data-eq-op]')) {
      event.preventDefault();
      const result = document.getElementById('eq-result');
      if (result) result.focus();
      else checkGuidedEquation(lv);
      return;
    }
    if (target.matches?.('[data-eq-result]')) {
      event.preventDefault();
      checkGuidedEquation(lv);
      return;
    }
    if (!target.matches?.('input[data-field]')) return;
    event.preventDefault();
    if (lv.mode === 'fade') checkFade(lv);
    else if (lv.mode === 'formula' || lv.mode === 'word') checkTwo(lv);
  });

  $('again').addEventListener('click', () => {
    seed = (K.S.seed + 1) >>> 0;
    resultFocused = false;
    resultEl.hidden = true;
    K.api.reset(seed);
  });

  function canGoBack(lv) {
    return Boolean(lv) && (K.S.level > 0 || (lv.mode === 'guided' && ui.phase > 0));
  }

  function goBack() {
    const lv = current();
    if (!lv || status() !== 'playing' || !canGoBack(lv)) return;
    if (lv.mode === 'guided' && ui.phase > 0) {
      ui.phase -= 1;
      ui.eqOp = '';
      ui.eqResult = '';
      ui.remain = '';
      ui.msg = null;
      render();
      return;
    }
    ui.msg = null;
    K.api.step('back');
  }

  function backToStart() {
    const reset = document.querySelector('#menu [data-ga-ui="reset"]');
    if (reset) reset.click();
  }

  $('back').addEventListener('click', goBack);
  $('home').addEventListener('click', backToStart);

  langBtn.addEventListener('click', switchLanguage);

  async function switchLanguage() {
    const next = t.lang === 'zh-CN' ? 'en' : 'zh-CN';
    t = await window.GAI18nLoad(next);
    const query = new URLSearchParams(location.search);
    query.set('lang', next);
    history.replaceState(null, '', `?${query}`);
    for (const button of document.querySelectorAll('[data-ga-locale-switch]')) {
      button.textContent = t('lang.switch');
      button.setAttribute('aria-label', t('lang.label'));
    }
    render();
  }

  for (const button of document.querySelectorAll('[data-ga-locale-switch]')) {
    if (button !== langBtn) button.addEventListener('click', switchLanguage);
  }

  K.on((event) => {
    if (event === 'reset') {
      ui.level = -1;
      ui.msg = null;
      ui.values = {};
      ui.phase = 0;
      ui.eqOp = '';
      ui.eqResult = '';
      ui.remain = '';
      resultFocused = false;
    }
    render();
  });

  window.addEventListener('ga:run-state', () => render());

  K.api.reset(seed);
  window.__GA__ = K.api;
  render();
})();