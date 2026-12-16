// Pure rules for 小账本 (Market Ledger).
// No DOM, no Math.random, no Date: only S and the tools the kernel passes in.
// Four chapters hold the child's answers; every correct step is a legal action,
// and the view only gets to move on when the rules accept it.
(() => {
  const SOUP = 15;
  const MEAT = 21;
  const BUDGET = 60;
  const BEATS = ['list', 'shares', 'plans', 'profit'];

  const totalOf = (bowls) => bowls.reduce((sum, meat) => sum + (meat ? MEAT : SOUP), 0);
  const keyOf = (bowls) => bowls.join('');

  function freshQ3() {
    return { phase: 0, who: null, teacher: 'adult', student: 'student', borrow: 0, total: 5500, valid: true, saving: null, label: 'separate' };
  }

  function q3Calc(q) {
    let teacherCost;
    let studentCost;
    let groupCount = 0;
    let valid = true;
    let label = 'separate';

    if (q.student === 'group') {
      teacherCost = q.teacher === 'group' ? 20 * 30 : 20 * 50;
      studentCost = 180 * 30;
      groupCount = (q.teacher === 'group' ? 20 : 0) + 180;
      label = q.teacher === 'group' ? 'all-group' : 'students-group';
    } else if (q.teacher === 'group' && q.borrow === 5) {
      teacherCost = 25 * 30;
      studentCost = 175 * 25;
      groupCount = 25;
      label = 'mixed';
    } else if (q.teacher === 'group') {
      teacherCost = 20 * 30;
      studentCost = 180 * 25;
      groupCount = 20;
      valid = false;
      label = 'short';
    } else {
      teacherCost = 20 * 50;
      studentCost = 180 * 25;
      label = 'separate';
    }

    return { teacherCost, studentCost, groupCount, valid, total: teacherCost + studentCost, label };
  }

  function syncQ3(q) {
    const plan = q3Calc(q);
    q.total = plan.total;
    q.valid = plan.valid;
    q.label = plan.label;
    q.teacherCost = plan.teacherCost;
    q.studentCost = plan.studentCost;
    q.groupCount = plan.groupCount;
  }

  function q1Actions(S) {
    if (S.q1.phase === 'first') {
      return [{ id: 'q1-record' }];
    }
    if (S.q1.phase === 'build') {
      return [
        { id: 'q1-toggle-0', index: 0 },
        { id: 'q1-toggle-1', index: 1 },
        { id: 'q1-toggle-2', index: 2 },
        { id: 'q1-record' },
      ];
    }
    if (S.q1.phase === 'count') {
      return [
        { id: 'q1-toggle-0', index: 0 },
        { id: 'q1-toggle-1', index: 1 },
        { id: 'q1-toggle-2', index: 2 },
        { id: 'q1-no-more' },
        { id: 'q1-more' },
      ];
    }
    return [{ id: 'q1-next' }];
  }

  function q2Actions(S) {
    const phase = S.q2.phase;
    if (phase === 0) return [2, 3, 4, 6].map((n) => ({ id: `q2-ratio-${n}`, value: n }));
    if (phase === 1) return [6, 9, 12, 15].map((n) => ({ id: `q2-shares-${n}`, value: n }));
    if (phase === 2) return [1, 2, 3, 4, 6].map((n) => ({ id: `q2-share-${n}`, value: n }));
    if (phase === 3) return [3, 6, 9, 12].map((n) => ({ id: `q2-pen-${n}`, value: n }));
    return [{ id: 'q2-next' }];
  }

  function q3Actions(S) {
    const q = S.q3;
    if (q.phase === 0) return ['teacher', 'student', 'both'].map((who) => ({ id: `q3-who-${who}`, who }));
    if (q.phase === 1) {
      const actions = [
        { id: 'q3-teacher-adult' },
        { id: 'q3-teacher-group' },
        { id: 'q3-student-student' },
        { id: 'q3-student-group' },
      ];
      if (q.teacher === 'group' && q.student === 'student') {
        actions.push(q.borrow === 5 ? { id: 'q3-borrow-0' } : { id: 'q3-borrow-5' });
      }
      if (q.valid) actions.push({ id: 'q3-submit' });
      return actions;
    }
    if (q.phase === 2) return [300, 375, 400, 500].map((n) => ({ id: `q3-save-${n}`, value: n }));
    return [{ id: 'q3-next' }];
  }

  function q4Actions(S) {
    const phase = S.q4.phase;
    if (phase === 0) return [1500, 1800, 2400].map((n) => ({ id: `q4-cost-${n}`, value: n }));
    if (phase === 1) return [1800, 1900, 2400].map((n) => ({ id: `q4-revenue-${n}`, value: n }));
    if (phase === 2) return ['profit', 'loss', 'unsure'].map((verdict) => ({ id: `q4-verdict-${verdict}`, verdict }));
    if (phase === 3) return [200, 250, 300, 375].map((n) => ({ id: `q4-remain-${n}`, value: n }));
    if (phase === 4) return [100, 350, 475, 600].map((n) => ({ id: `q4-final-${n}`, value: n }));
    return [{ id: 'q4-next' }];
  }

  function actions(S) {
    if (S.done >= 4) return [];
    if (S.chapter === 0) return q1Actions(S);
    if (S.chapter === 1) return q2Actions(S);
    if (S.chapter === 2) return q3Actions(S);
    return q4Actions(S);
  }

  function wrong(S, step, extra) {
    S.mistakes += 1;
    S.last = { kind: 'wrong', step, ...extra };
  }

  function right(S, step, extra) {
    S.last = { kind: 'ok', step, ...extra };
  }

  function applyQ1(S, action) {
    const q = S.q1;
    if (action.id.startsWith('q1-toggle-')) {
      const index = Number(action.id.slice(-1));
      if (index >= 0 && index < 3) {
        q.bowls[index] = q.bowls[index] ? 0 : 1;
        S.last = null;
      }
      return;
    }
    if (action.id === 'q1-record') {
      S.tries += 1;
      const total = totalOf(q.bowls);
      const key = keyOf(q.bowls);
      if (total > BUDGET) {
        wrong(S, 'q1-over', { total });
        return;
      }
      if (q.plans.includes(key)) {
        wrong(S, 'q1-duplicate', { total });
        return;
      }
      q.plans.push(key);
      right(S, 'q1-record', { total, count: q.plans.length });
      if (q.phase === 'first') q.phase = 'build';
      else if (q.plans.length >= 3) q.phase = 'count';
      return;
    }
    if (action.id === 'q1-more') {
      wrong(S, 'q1-more');
      return;
    }
    if (action.id === 'q1-no-more') {
      const lastPlan = q.plans[q.plans.length - 1];
      if (lastPlan) q.bowls = lastPlan.split('').map(Number);
      q.phase = 'done';
      right(S, 'q1-count', { count: q.plans.length });
      return;
    }
    if (action.id === 'q1-next') {
      S.chapter = 1;
      S.done = Math.max(S.done, 1);
      S.last = null;
    }
  }

  function applyQ2(S, action) {
    const q = S.q2;
    const match = (prefix) => action.id.startsWith(prefix) ? Number(action.id.slice(prefix.length)) : null;
    const value = match('q2-' + ['ratio', 'shares', 'share', 'pen'][q.phase] + '-');
    if (value != null && Number.isFinite(value)) {
      S.tries += 1;
      const target = [3, 12, 3, 9][q.phase];
      if (value !== target) {
        wrong(S, `q2-${['ratio', 'shares', 'share', 'pen'][q.phase]}`, { value });
        return;
      }
      if (q.phase === 0) q.ratio = value;
      else if (q.phase === 1) q.shares = value;
      else if (q.phase === 2) q.share = value;
      else if (q.phase === 3) q.pen = value;
      q.phase += 1;
      right(S, 'q2-step', { value });
      return;
    }
    if (action.id === 'q2-next') {
      S.chapter = 2;
      S.done = Math.max(S.done, 2);
      S.last = null;
    }
  }

  function applyQ3(S, action) {
    const q = S.q3;
    if (action.id.startsWith('q3-who-')) {
      S.tries += 1;
      const who = action.id.slice('q3-who-'.length);
      if (who !== 'teacher') {
        wrong(S, 'q3-who', { who });
        return;
      }
      q.who = who;
      q.phase = 1;
      right(S, 'q3-who');
      return;
    }
    if (action.id === 'q3-teacher-adult' || action.id === 'q3-teacher-group') {
      q.teacher = action.id === 'q3-teacher-group' ? 'group' : 'adult';
      if (q.teacher === 'adult') q.borrow = 0;
      syncQ3(q);
      S.last = null;
      return;
    }
    if (action.id === 'q3-student-student' || action.id === 'q3-student-group') {
      q.student = action.id === 'q3-student-group' ? 'group' : 'student';
      if (q.student === 'group') q.borrow = 0;
      syncQ3(q);
      S.last = null;
      return;
    }
    if (action.id === 'q3-borrow-0' || action.id === 'q3-borrow-5') {
      q.borrow = action.id === 'q3-borrow-5' ? 5 : 0;
      syncQ3(q);
      S.last = null;
      return;
    }
    if (action.id === 'q3-submit') {
      S.tries += 1;
      if (!q.valid) {
        wrong(S, 'q3-invalid', { total: q.total });
        return;
      }
      if (q.total !== 5125) {
        wrong(S, 'q3-notmin', { total: q.total });
        return;
      }
      q.phase = 2;
      right(S, 'q3-min', { total: q.total });
      return;
    }
    const saving = action.id.startsWith('q3-save-') ? Number(action.id.slice('q3-save-'.length)) : null;
    if (saving != null && Number.isFinite(saving)) {
      S.tries += 1;
      if (saving !== 375) {
        wrong(S, 'q3-save', { value: saving });
        return;
      }
      q.saving = 375;
      q.phase = 3;
      right(S, 'q3-save', { value: saving });
      return;
    }
    if (action.id === 'q3-next') {
      S.chapter = 3;
      S.done = Math.max(S.done, 3);
      S.last = null;
    }
  }

  function applyQ4(S, action) {
    const q = S.q4;
    const step = q.phase === 0 ? 'cost' : q.phase === 1 ? 'revenue' : q.phase === 3 ? 'remain' : q.phase === 4 ? 'final' : null;
    if (step) {
      const prefix = 'q4-' + step + '-';
      if (action.id.startsWith(prefix)) {
        S.tries += 1;
        const value = Number(action.id.slice(prefix.length));
        const target = { cost: 1800, revenue: 1900, remain: 250, final: 350 }[step];
        if (value !== target) {
          wrong(S, 'q4-' + step, { value });
          return;
        }
        if (step === 'cost') q.cost = value;
        else if (step === 'revenue') q.revenue = value;
        else if (step === 'remain') q.remain = value;
        else if (step === 'final') q.finalProfit = value;
        q.phase += 1;
        right(S, 'q4-step', { value });
        return;
      }
    }
    if (action.id.startsWith('q4-verdict-')) {
      S.tries += 1;
      const verdict = action.id.slice('q4-verdict-'.length);
      if (verdict !== 'profit') {
        wrong(S, 'q4-verdict', { verdict });
        return;
      }
      q.verdict = verdict;
      q.phase = 3;
      right(S, 'q4-verdict');
      return;
    }
    if (action.id === 'q4-next') {
      S.chapter = 4;
      S.done = Math.max(S.done, 4);
      S.last = null;
    }
  }

  function apply(S, action) {
    if (action.id === 'wait') return;
    if (S.chapter === 0) applyQ1(S, action);
    else if (S.chapter === 1) applyQ2(S, action);
    else if (S.chapter === 2) applyQ3(S, action);
    else if (S.chapter === 3) applyQ4(S, action);
  }

  function status(S) {
    return S.done >= 4 ? 'won' : 'playing';
  }

  function progress(S) {
    const q1 = Math.min(3, S.q1.plans.length)
      + (S.q1.phase === 'count' || S.q1.phase === 'done' ? 1 : 0)
      + (S.q1.phase === 'done' ? 1 : 0);
    const q2 = S.q2.phase + (S.done >= 2 ? 1 : 0);
    const q3 = (S.q3.who ? 1 : 0)
      + (S.q3.phase >= 2 ? 1 : 0)
      + (S.q3.saving != null ? 1 : 0)
      + (S.done >= 3 ? 1 : 0);
    const q4 = S.q4.phase + (S.done >= 4 ? 1 : 0);
    const reached = S.done >= 4 ? 20 : [q1, q2, q3, q4][S.chapter];
    return Math.max(0, Math.min(1, reached / 20));
  }

  function tags(S, action) {
    if (action.id === 'wait') return [];
    if (action.id === 'q1-record') {
      const total = totalOf(S.q1.bowls);
      const key = keyOf(S.q1.bowls);
      if (total > BUDGET || S.q1.plans.includes(key) || S.q1.plans.length >= 3) return ['K1:violate', 'K5:violate'];
      return ['knowledge:list', 'K1'];
    }
    if (action.id === 'q1-no-more') return ['knowledge:list', 'K1'];
    if (action.id === 'q1-more') return ['K1:violate', 'K5:violate'];
    if (action.id === 'q1-next') return ['K5'];
    if (action.id.startsWith('q1-toggle-')) return [];
    if (action.id.startsWith('q2-')) {
      const target = [3, 12, 3, 9][S.q2.phase];
      const value = Number(action.id.split('-').at(-1));
      if (action.id === 'q2-next') return ['K5'];
      return value === target ? ['knowledge:shares', 'K2'] : ['K2:violate', 'K5:violate'];
    }
    if (action.id.startsWith('q3-')) {
      if (action.id === 'q3-who-teacher') return ['knowledge:plans', 'K3'];
      if (action.id === 'q3-submit') return S.q3.total === 5125 ? ['knowledge:plans', 'K3'] : ['K3:violate', 'K5:violate'];
      if (action.id === 'q3-save-375') return ['knowledge:plans', 'K3'];
      if (action.id.startsWith('q3-who-')) return ['K3:violate', 'K5:violate'];
      if (action.id.startsWith('q3-save-')) return ['K3:violate', 'K5:violate'];
      if (action.id === 'q3-next') return ['K5'];
      return [];
    }
    if (action.id.startsWith('q4-')) {
      if (action.id === 'q4-cost-1800') return ['knowledge:profit', 'K4'];
      if (action.id === 'q4-revenue-1900') return ['knowledge:profit', 'K4'];
      if (action.id === 'q4-verdict-profit') return ['knowledge:profit', 'K4'];
      if (action.id === 'q4-remain-250') return ['knowledge:profit', 'K4'];
      if (action.id === 'q4-final-350') return ['knowledge:profit', 'K4'];
      if (action.id === 'q4-next') return ['K5'];
      return ['K4:violate', 'K5:violate'];
    }
    return [];
  }

  window.GAME_RULES = {
    init(seed) {
      return {
        seed: (seed >>> 0) || 1,
        chapter: 0,
        done: 0,
        tries: 0,
        mistakes: 0,
        last: null,
        q1: { bowls: [0, 0, 0], plans: [], phase: 'first' },
        q2: { phase: 0, ratio: null, shares: null, share: null, pen: null },
        q3: freshQ3(),
        q4: { phase: 0, cost: null, revenue: null, verdict: null, remain: null, finalProfit: null },
      };
    },

    actions(S) {
      const list = actions(S);
      list.push({ id: 'wait', idle: true });
      return list;
    },

    apply,
    status,
    progress,
    tags,

    phase(S) {
      return S.done >= 4 ? 'done' : BEATS[S.chapter];
    },

    env: {
      observe(S) {
        return {
          chapter: S.chapter,
          done: S.done,
          q1: { plans: S.q1.plans.slice(), phase: S.q1.phase },
          q2: { phase: S.q2.phase, share: S.q2.share, pen: S.q2.pen },
          q3: { phase: S.q3.phase, total: S.q3.total, valid: S.q3.valid },
          q4: { phase: S.q4.phase, remain: S.q4.remain, finalProfit: S.q4.finalProfit },
          finished: S.done >= 4,
        };
      },
      task() { return {}; },
      setup() {},
      verify(S) {
        const outcome = status(S);
        return { success: outcome === 'won', outcome, score: S.done };
      },
    },
  };

  // Expose the derived planner for tests and for the view's labels.
  window.GAME_RULES.q3Calc = q3Calc;
  window.GAME_RULES.totalOf = totalOf;
})();
