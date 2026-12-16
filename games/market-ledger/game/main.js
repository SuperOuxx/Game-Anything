// View for 小账本. The rules hold the answers and progress; this file turns them
// into a quiet paper worksheet: bowls to switch, blocks to count, tickets to compare,
// and one price slider at the end.
(async function () {
  const t = await window.GAI18n;
  const K = window.GAKernel(window.GAME_RULES);
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);

  const board = $('board');
  const app = $('app');
  const stageEl = $('stage');
  const dotsEl = $('dots');
  const feedbackEl = $('feedback');
  const tipEl = $('tip');
  const resultEl = $('result');
  const reviewEl = $('review');
  const backBtn = $('back');

  const BEATS = ['list', 'shares', 'plans', 'profit'];
  const PEOPLE = ['ch1.person0', 'ch1.person1', 'ch1.person2'];
  let seed = Number(params.get('seed')) || 1;
  let ui = { feedback: null };
  let undoStack = [];
  let resultFocused = false;

  const status = () => K.api.status();
  const money = (n) => `${n} 元`;
  const totalOf = (bowls) => bowls.reduce((sum, meat) => sum + (meat ? 21 : 15), 0);
  const planKey = (bowls) => bowls.join('');

  function resetUi() {
    ui = { feedback: null };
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
      feedbackEl.textContent = '';
      feedbackEl.className = 'feedback';
      tipEl.textContent = '';
      renderResult(S);
      return;
    }
    const chapter = Math.min(S.chapter, 3);
    backBtn.disabled = undoStack.length === 0;
    backBtn.setAttribute('aria-label', undoStack.length ? t('back.label') : t('back.first'));
    stageEl.textContent = t('stage.progress', { n: chapter + 1, total: 4 });
    renderDots(S, chapter);
    board.innerHTML = chapterHTML(S);
    renderFeedback();
    tipEl.textContent = t('goal.short');
    document.title = t('title');
  }

  function renderDots(S, chapter) {
    const items = BEATS.map((_, index) => {
      const li = document.createElement('li');
      li.title = t('progress.dot', { n: index + 1 });
      if (index < S.done) li.className = 'done';
      else if (index === chapter && status() === 'playing') li.className = 'now';
      return li;
    });
    dotsEl.replaceChildren(...items);
  }

  function renderResult(S) {
    stageEl.textContent = t('stage.progress', { n: 4, total: 4 });
    renderDots(S, 4);
    reviewEl.innerHTML = [1, 2, 3, 4].map((n) => `
      <li><span class="index">${n}</span><span>${t(`result.habit${n}`)}</span></li>`).join('');
    if (!resultFocused) {
      resultFocused = true;
      requestAnimationFrame(() => $('again').focus({ preventScroll: true }));
    }
  }

  // ------------------------------------------------------------------ shared UI

  function renderFeedback() {
    feedbackEl.className = 'feedback';
    feedbackEl.textContent = ui.feedback ? ui.feedback.text : '';
    if (ui.feedback?.tone) feedbackEl.classList.add(ui.feedback.tone);
  }

  function showFeedback(key, vars = {}, tone = 'warn') {
    ui.feedback = { text: t(key, vars), tone };
    renderFeedback();
  }

  function clearFeedback() {
    ui.feedback = null;
    renderFeedback();
  }

  function focusAfterRender(selector) {
    requestAnimationFrame(() => {
      const target = typeof selector === 'string' ? document.querySelector(selector) : selector;
      if (target) target.focus({ preventScroll: true });
    });
  }

  function wrongMessage() {
    const last = K.S.last;
    if (!last || last.kind !== 'wrong') return 'feedback.retry';
    if (last.step === 'q1-over') return ['ch1.hint.over', { total: last.total, over: last.total - 60 }];
    if (last.step === 'q1-duplicate') return ['ch1.hint.duplicate', {}];
    if (last.step === 'q1-more') return ['ch1.hint.more', {}];
    if (last.step === 'q2-ratio') return ['ch2.ratio.hint', {}];
    if (last.step === 'q2-shares') return ['ch2.shares.hint', {}];
    if (last.step === 'q2-share') return ['ch2.share.hint', {}];
    if (last.step === 'q2-pen') return ['ch2.pen.hint', {}];
    if (last.step === 'q3-who') return ['ch3.who.hint', {}];
    if (last.step === 'q3-invalid') return ['ch3.hint.invalid', {}];
    if (last.step === 'q3-notmin') return ['ch3.hint.notmin', { total: last.total }];
    if (last.step === 'q3-save') return ['ch3.save.hint', {}];
    if (last.step === 'q4-cost') return ['ch4.cost.hint', {}];
    if (last.step === 'q4-revenue') return ['ch4.revenue.hint', {}];
    if (last.step === 'q4-verdict') return ['ch4.verdict.hint', {}];
    if (last.step === 'q4-remain') return ['ch4.remain.hint', {}];
    if (last.step === 'q4-final') return ['ch4.final.hint', {}];
    return 'feedback.retry';
  }

  function runAction(id, { focus = null, next = false } = {}) {
    const legal = K.api.legalActions().some((a) => a.id === id);
    if (!legal) {
      showFeedback('feedback.retry');
      return false;
    }
    clearFeedback();
    undoStack.push(K.api.snapshot());
    if (undoStack.length > 80) undoStack.shift();
    K.api.step(id);
    if (K.S.last?.kind === 'wrong') {
      const [key, vars] = wrongMessage();
      showFeedback(key, vars);
      if (focus) focusAfterRender(`#${CSS.escape(focus)}`);
      return false;
    }
    if (next) focusAfterRender(board.querySelector('[data-answer]'));
    return true;
  }

  function goBack() {
    if (status() !== 'playing' || !undoStack.length) return;
    const snap = undoStack.pop();
    clearFeedback();
    K.api.restore(snap);
    focusAfterRender(board.querySelector('[data-answer], [data-act]'));
  }

  function backToStart() {
    const reset = document.querySelector('#menu [data-ga-ui="reset"]');
    if (reset) reset.click();
  }

  // ------------------------------------------------------------------ chapter 1

  function planText(key) {
    let meat = 0;
    for (const ch of key) if (ch === '1') meat += 1;
    const soup = key.length - meat;
    const parts = [];
    if (soup) parts.push(t('ch1.planSoup', { n: soup }));
    if (meat) parts.push(t('ch1.planMeat', { n: meat }));
    const total = totalOf(key.split('').map(Number));
    return t('ch1.planLine', { parts: parts.join(' + '), total });
  }

  function q1HTML(S) {
    const q = S.q1;
    const total = totalOf(q.bowls);
    const over = Math.max(0, total - 60);
    const left = Math.max(0, 60 - total);
    const pct = Math.min(100, Math.round((total / 60) * 100));
    const bowls = q.bowls.map((meat, index) => `
      <li class="bowl-card ${meat ? 'meat' : ''}">
        <span class="who">${t(PEOPLE[index])}</span>
        <div class="bowl-art" aria-hidden="true">
          <span class="bowl-fill"></span>
          <span class="bowl-rim"></span>
          ${meat ? '<span class="bowl-dot"></span>' : ''}
        </div>
        ${q.phase === 'first' || q.phase === 'done'
          ? `<span class="choice static">${meat ? t('ch1.choice.meat', { price: 21 }) : t('ch1.choice.soup', { price: 15 })}</span>`
          : `<button class="choice ${meat ? 'on' : ''}" type="button" data-act="q1-toggle-${index}" data-ga-action="q1-toggle-${index}" aria-pressed="${meat ? 'true' : 'false'}">
               ${meat ? t('ch1.choice.meat', { price: 21 }) : t('ch1.choice.soup', { price: 15 })}
             </button>
             <span class="choice-hint" ${index === 0 ? 'data-ga-prompt="q1-toggle-0"' : ''}>${t('ch1.tap')}</span>`}
      </li>`).join('');
    const plans = q.plans.map((key, index) => `
      <li><span class="no">${index + 1}</span><span>${planText(key)}</span></li>`).join('');
    const ledger = `
      <section class="ledger" aria-label="${t('ch1.ledger')}" ${q.plans.length ? 'data-ga-confirmed="q1-record"' : ''}>
        <h3>${t('ch1.ledger')}</h3>
        ${q.plans.length ? `<ol>${plans}</ol>` : `<p class="empty">${t('ch1.ledger.empty')}</p>`}
      </section>`;
    const meter = `
      <div class="budget ${over ? 'over' : ''}">
        <div class="budget-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <div class="budget-row">
          <span>${t('ch1.total', { total })}</span>
          <span class="budget-note">${over ? t('ch1.over', { over }) : t('ch1.left', { left })}</span>
        </div>
      </div>`;
    let tailMain = '';
    let tailSide = '';
    if (q.phase === 'first' || q.phase === 'build') {
      tailMain = `
        ${q.phase === 'first' ? `<p class="prompt" data-ga-prompt="q1-record">${t('ch1.prompt.first')}</p>` : ''}
        <div class="work-actions">
          <button class="btn primary" type="button" data-act="q1-record" data-ga-action="q1-record">${t('ch1.record')}</button>
        </div>`;
    } else if (q.phase === 'count') {
      tailSide = `
        <p class="prompt">${t('ch1.prompt.count', { count: q.plans.length })}</p>
        <div class="work-actions">
          <button class="btn primary" type="button" data-act="q1-no-more">${t('ch1.noMore')}</button>
          <button class="btn ghost" type="button" data-act="q1-more">${t('ch1.more')}</button>
        </div>`;
    } else {
      const amounts = q.plans.map((key) => totalOf(key.split('').map(Number))).sort((a, b) => a - b);
      tailSide = `
        <div class="conclusion">
          <p>${t('ch1.prompt.done', { a: amounts[0], b: amounts[1], c: amounts[2] })}</p>
          <div class="work-actions">
            <button class="btn primary" type="button" data-act="q1-next">${t('action.next')}</button>
          </div>
          <p class="verify">${t('ch1.verify', { a: amounts[0], b: amounts[1], c: amounts[2] })}</p>
        </div>`;
    }
    return `
      ${problemCard(S)}
      <div class="q1-grid">
        <div class="q1-main">
          ${q.phase === 'build' ? `<p class="prompt">${t('ch1.prompt.build')}</p>` : ''}
          <ul class="bowls">${bowls}</ul>
          ${meter}
          ${tailMain}
        </div>
        <aside class="q1-side">
          ${ledger}
          ${tailSide}
        </aside>
      </div>`;
  }

  // ------------------------------------------------------------------ chapter 2

  function pairHTML(index, showUnits) {
    return `
      <li class="pair">
        <span class="pair-label">${t('ch2.pair', { n: index + 1 })}</span>
        <div class="pair-row">
          <span class="pair-name">${t('ch2.ball')}</span>
          ${showUnits
            ? `<span class="unit-block one" aria-hidden="true"></span><span class="unit-caption">${t('ch2.block.ball')}</span>`
            : `<span class="pen-shape short" aria-hidden="true"></span>`}
        </div>
        <div class="pair-row">
          <span class="pair-name">${t('ch2.pen')}</span>
          ${showUnits
            ? `<span class="unit-block three" aria-hidden="true"><i></i><i></i><i></i></span><span class="unit-caption">${t('ch2.block.pen')}</span>`
            : `<span class="pen-shape long" aria-hidden="true"></span>`}
        </div>
      </li>`;
  }

  function answerForm(step, question, hintKey, unit = '元', inputId = step) {
    return `
      <form class="answer" data-step="${step}" data-hint="${hintKey}">
        <label for="${inputId}">${question}</label>
        <div class="answer-row">
          <input id="${inputId}" data-answer type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4"
                 autocomplete="off" spellcheck="false" />
          <span class="unit">${unit}</span>
          <button class="btn primary" type="submit">${t('action.check')}</button>
        </div>
      </form>`;
  }

  function q2HTML(S) {
    const q = S.q2;
    const showUnits = q.phase >= 1;
    const pairs = [0, 1, 2].map((i) => pairHTML(i, showUnits)).join('');
    const sharesLine = q.phase >= 2
      ? `<p class="shares-note">${t('ch2.totalShares', { n: 12 })}</p>`
      : '';
    let tail;
    if (q.phase < 4) {
      const steps = ['q2-ratio', 'q2-shares', 'q2-share', 'q2-pen'];
      const questions = ['ch2.ratio.q', 'ch2.shares.q', 'ch2.share.q', 'ch2.pen.q'];
      const hints = ['ch2.ratio.hint', 'ch2.shares.hint', 'ch2.share.hint', 'ch2.pen.hint'];
      const units = ['支', '份', '元', '元'];
      tail = answerForm(steps[q.phase], t(questions[q.phase]), hints[q.phase], units[q.phase]);
    } else {
      const penTotal = q.pen * 3;
      const ballTotal = q.share * 3;
      tail = `
        <div class="conclusion">
          <p>${t('ch2.prompt.4', { ball: q.share, pen: q.pen })}</p>
          <div class="work-actions">
            <button class="btn primary" type="button" data-act="q2-next">${t('action.next')}</button>
          </div>
          <p class="verify">${t('ch2.verify', { penTotal, ballTotal, sum: penTotal + ballTotal })}</p>
        </div>`;
    }
    return `
      ${problemCard(S)}
      ${q.phase < 4 ? `<p class="prompt">${t(`ch2.prompt.${q.phase}`, { ball: q.share ?? 3, pen: q.pen ?? 9 })}</p>` : ''}
      <ul class="pairs">${pairs}</ul>
      ${sharesLine}
      ${tail}`;
  }

  // ------------------------------------------------------------------ chapter 3

  function q3HTML(S) {
    const q = S.q3;
    const tickets = `
      <div class="ticket-strip">
        <span class="ticket"><b>${t('ch3.ticket.adult')}</b></span>
        <span class="ticket"><b>${t('ch3.ticket.student')}</b></span>
        <span class="ticket"><b>${t('ch3.ticket.group')}</b></span>
      </div>`;
    if (q.phase === 0) {
      return `
        ${problemCard(S)}
        ${tickets}
        <p class="prompt">${t('ch3.who.q')}</p>
        <div class="choice-row">
          <button class="btn primary" type="button" data-act="q3-who-teacher">${t('ch3.who.teacher')}</button>
          <button class="btn" type="button" data-act="q3-who-student">${t('ch3.who.student')}</button>
          <button class="btn" type="button" data-act="q3-who-both">${t('ch3.who.both')}</button>
        </div>`;
    }

    const borrow = q.teacher === 'group' && q.student === 'student'
      ? `<label class="borrow">
           <input id="borrow" type="checkbox" data-borrow ${q.borrow === 5 ? 'checked' : ''}>
           <span>${t('ch3.borrow')}</span>
         </label>`
      : '';
    const summary = t(`ch3.summary.${q.label}`, { total: q.total });
    const builder = `
      <div class="plan">
        <div class="plan-row">
          <span class="row-label">${t('ch3.teacher.row')}</span>
          <div class="seg">
            <button class="seg-btn ${q.teacher === 'adult' ? 'on' : ''}" type="button" data-act="q3-teacher-adult" aria-pressed="${q.teacher === 'adult'}">${t('ch3.teacher.adult')}</button>
            <button class="seg-btn ${q.teacher === 'group' ? 'on' : ''}" type="button" data-act="q3-teacher-group" aria-pressed="${q.teacher === 'group'}">${t('ch3.teacher.group')}</button>
          </div>
        </div>
        <div class="plan-row">
          <span class="row-label">${t('ch3.student.row')}</span>
          <div class="seg">
            <button class="seg-btn ${q.student === 'student' ? 'on' : ''}" type="button" data-act="q3-student-student" aria-pressed="${q.student === 'student'}">${t('ch3.student.student')}</button>
            <button class="seg-btn ${q.student === 'group' ? 'on' : ''}" type="button" data-act="q3-student-group" aria-pressed="${q.student === 'group'}">${t('ch3.student.group')}</button>
          </div>
        </div>
        ${borrow}
      </div>`;
    const totalCard = `
      <div class="total-card ${q.valid ? '' : 'warn'}">
        <p class="summary-line">${summary}</p>
        <p class="total-line">${t('ch3.total', { total: q.total })}</p>
        ${q.valid ? '' : `<p class="warn-line">${t('ch3.invalid', { n: q.groupCount, left: 25 - q.groupCount })}</p>`}
      </div>`;

    if (q.phase === 1) {
      return `
        ${problemCard(S)}
        ${tickets}
        <p class="note">${t('ch3.who.ok')}</p>
        <p class="prompt">${t('ch3.prompt.1')}</p>
        <div class="plan-grid">${builder}${totalCard}</div>
        <div class="work-actions">
          ${q.valid
            ? `<button class="btn primary" type="button" data-act="q3-submit">${t('ch3.submit')}</button>`
            : `<button class="btn primary" type="button" disabled>${t('ch3.submit')}</button>`}
        </div>`;
    }

    if (q.phase === 2) {
      return `
        ${problemCard(S)}
        ${tickets}
        <div class="plan-grid">${builder}${totalCard}</div>
        <p class="note">${t('ch3.separateTotal')}</p>
        ${answerForm('q3-save', t('ch3.save.q', { total: 5125 }), 'ch3.save.hint', '元')}`;
    }

    return `
      ${problemCard(S)}
      ${tickets}
      <div class="conclusion">
        <p>${t('ch3.done')}</p>
        <div class="work-actions">
          <button class="btn primary" type="button" data-act="q3-next">${t('action.next')}</button>
        </div>
        <p class="verify">${t('ch3.verify')}</p>
      </div>`;
  }

  // ------------------------------------------------------------------ chapter 4

  function q4HTML(S) {
    const q = S.q4;
    const discountCard = `
      <div class="discount">
        <p class="discount-fixed">${t('ch4.discountCard')}</p>
      </div>`;
    if (q.phase === 0) {
      return `
        ${problemCard(S)}
        <p class="prompt">${t('ch4.prompt.0')}</p>
        ${answerForm('q4-cost', t('ch4.cost.q'), 'ch4.cost.hint', '元')}`;
    }
    if (q.phase === 1) {
      return `
        ${problemCard(S)}
        <p class="prompt">${t('ch4.prompt.1')}</p>
        ${answerForm('q4-revenue', t('ch4.revenue.q'), 'ch4.revenue.hint', '元')}`;
    }
    if (q.phase === 2) {
      return `
        ${problemCard(S)}
        <p class="prompt">${t('ch4.verdict.q', { cost: q.cost, revenue: q.revenue })}</p>
        <div class="choice-row">
          <button class="btn primary" type="button" data-act="q4-verdict-profit">${t('ch4.verdict.profit')}</button>
          <button class="btn" type="button" data-act="q4-verdict-loss">${t('ch4.verdict.loss')}</button>
          <button class="btn" type="button" data-act="q4-verdict-unsure">${t('ch4.verdict.unsure')}</button>
        </div>`;
    }
    if (q.phase === 3) {
      return `
        ${problemCard(S)}
        <p class="profit-note">${t('ch4.profitNow', { profit: q.revenue - q.cost })}</p>
        ${discountCard}
        ${answerForm('q4-remain', t('ch4.remain.q'), 'ch4.remain.hint', '元')}`;
    }
    if (q.phase === 4) {
      return `
        ${problemCard(S)}
        <p class="profit-note">${t('ch4.profitNow', { profit: q.revenue - q.cost })}</p>
        ${discountCard}
        <p class="profit-note">${t('ch4.remainNow', { remain: q.remain })}</p>
        ${answerForm('q4-final', t('ch4.final.q'), 'ch4.final.hint', '元')}`;
    }
    return `
      ${problemCard(S)}
      <div class="conclusion">
        <p>${t('ch4.done')}</p>
        <div class="work-actions">
          <button class="btn primary" type="button" data-act="q4-next">${t('action.next')}</button>
        </div>
        <p class="verify">${t('ch4.verify')}</p>
      </div>`;
  }

  // ------------------------------------------------------------------ dispatch

  function chapterHTML(S) {
    if (S.chapter === 0) return q1HTML(S);
    if (S.chapter === 1) return q2HTML(S);
    if (S.chapter === 2) return q3HTML(S);
    return q4HTML(S);
  }

  function problemCard(S) {
    const n = Math.min(S.chapter + 1, 4);
    return `
      <div class="problem">
        <div class="problem-head"><span class="tag">${t(`ch${n}.tag`)}</span><span class="chapter-no">${t('chapter.no', { n })}</span></div>
        <h2>${t(`ch${n}.title`)}</h2>
        <p>${t(`ch${n}.problem`)}</p>
      </div>`;
  }

  // ------------------------------------------------------------------ input

  board.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]');
    if (!button || button.disabled) return;
    const id = button.dataset.act;
    if (id.endsWith('-next')) {
      runAction(id, { next: true });
      return;
    }
    runAction(id);
    if (id.startsWith('q1-toggle-') || id.startsWith('q3-teacher-')
      || id.startsWith('q3-student-') || id.startsWith('q3-borrow-')) {
      focusAfterRender(`[data-act="${id}"]`);
    }
  });

  board.addEventListener('change', (event) => {
    const box = event.target.closest('[data-borrow]');
    if (!box) return;
    runAction(box.checked ? 'q3-borrow-5' : 'q3-borrow-0');
  });

  board.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target.closest('[data-step]');
    if (!form) return;
    const input = form.querySelector('[data-answer]');
    const raw = input.value.replace(/[^\d]/g, '');
    const value = Number(raw);
    if (!raw || !Number.isInteger(value)) {
      showFeedback('feedback.needNumber');
      input.focus();
      return;
    }
    const id = `${form.dataset.step}-${value}`;
    const legal = K.api.legalActions().some((a) => a.id === id);
    if (!legal) {
      showFeedback(form.dataset.hint || 'feedback.retry');
      input.select();
      return;
    }
    runAction(id, { focus: input.id, next: true });
  });

  letterOnly();
  function letterOnly() {
    board.addEventListener('beforeinput', (event) => {
      if (!event.target.matches?.('[data-answer]')) return;
      if (event.data && /\D/.test(event.data)) event.preventDefault();
    });
  }

  // ------------------------------------------------------------------ lifecycle

  $('back').addEventListener('click', goBack);
  $('home').addEventListener('click', backToStart);

  $('again').addEventListener('click', () => {
    seed = (K.S.seed + 1) >>> 0;
    resultFocused = false;
    resultEl.hidden = true;
    resetUi();
    undoStack = [];
    K.api.reset(seed);
  });

  K.on((event) => {
    if (event === 'reset') {
      resetUi();
      undoStack = [];
      resultFocused = false;
      render();
      return;
    }
    render();
  });

  window.addEventListener('ga:run-state', () => render());

  K.api.reset(seed);
  window.__GA__ = K.api;
  render();
})();
