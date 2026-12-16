// Pure rules for 刚刚好 (sum and difference).
// No DOM, no Math.random, no Date: only S and the tools the kernel passes in.
// Each level gives a sum and a difference; the only legal answers are pairs that add up to
// the sum, so the kernel can verify both conditions without trusting the view.
(() => {
  const CONTEXTS = [
    { key: 'apples', unit: 'unit.apples' },
    { key: 'cookies', unit: 'unit.cookies' },
    { key: 'pens', unit: 'unit.pens' },
    { key: 'books', unit: 'unit.books' },
    { key: 'marbles', unit: 'unit.marbles' },
    { key: 'classes', unit: 'unit.classes' },
  ];

  const LEVELS = [
    { mode: 'drag', beat: 'drag', pairs: [[10, 2], [12, 4]] },
    { mode: 'drag', beat: 'drag', pairs: [[18, 4], [16, 4], [20, 6]] },
    { mode: 'guided', beat: 'guided', pairs: [[24, 6], [22, 4], [26, 8]] },
    { mode: 'fade', beat: 'fade', pairs: [[35, 7], [33, 5], [37, 9]] },
    { mode: 'formula', beat: 'formula', pairs: [[48, 12], [44, 8], [52, 16]] },
    { mode: 'word', beat: 'word', pairs: [[56, 8], [54, 6], [60, 10]] },
  ];

  // One classic mistake per level: alternate K1 and K2, but skip a mistake that
  // happens to equal the correct pair for this level's numbers.
  function misconception(level) {
    const preferred = level.index % 2 === 0 ? 'K1' : 'K2';
    const candidates = [
      { rule: 'K1', big: level.sum - level.diff },
      { rule: 'K2', big: Math.floor(level.sum / 2) + level.diff },
    ].filter((candidate) => candidate.big >= 0 && candidate.big <= level.sum
      && candidate.big !== level.sum - candidate.big && candidate.big !== level.big);
    return candidates.find((candidate) => candidate.rule === preferred) ?? candidates[0] ?? null;
  }

  window.GAME_RULES = {
    init(seed, t) {
      const variant = (((seed - 1) % 3) + 3) % 3;
      const levels = LEVELS.map((level, index) => {
        const pair = level.pairs[variant % level.pairs.length];
        const [sum, diff] = pair;
        return {
          index,
          mode: level.mode,
          beat: level.beat,
          sum,
          diff,
          big: (sum + diff) / 2,
          small: (sum - diff) / 2,
          ctx: CONTEXTS[(index + seed - 1) % CONTEXTS.length].key,
          unit: CONTEXTS[(index + seed - 1) % CONTEXTS.length].unit,
        };
      });
      return { level: 0, solved: 0, total: levels.length, tries: 0, mistakes: 0, last: null, levels };
    },

    actions(S) {
      const level = S.levels[S.level];
      if (!level) return [];
      const actions = [];
      // Offer the correct pair plus one classic mistake. K1 and K2 alternate by level,
      // so an episode still offers both misconceptions across its six levels.
      const mistake = misconception(level);
      const options = [level.big, ...(mistake ? [mistake.big] : [])]
        .filter((big) => big >= 0 && big <= level.sum && big !== level.sum - big);
      for (const big of options) {
        actions.push({ id: `submit-${big}-${level.sum - big}`, big, small: level.sum - big });
      }
      if (S.level > 0) actions.push({ id: 'back' });
      actions.push({ id: 'wait', idle: true });
      return actions;
    },

    apply(S, action) {
      if (action.id === 'wait') return;
      if (action.id === 'back') {
        if (S.level > 0) {
          S.level -= 1;
          S.solved = Math.max(0, S.solved - 1);
          S.last = null;
        }
        return;
      }
      const level = S.levels[S.level];
      S.tries += 1;
      if (action.big === level.big && action.small === level.small) {
        S.solved += 1;
        S.level += 1;
        S.last = { kind: 'right', big: action.big, small: action.small };
      } else {
        S.mistakes += 1;
        S.last = { kind: 'wrong', big: action.big, small: action.small };
      }
    },

    status(S) { return S.solved >= S.total ? 'won' : 'playing'; },

    phase(S) { return S.levels[S.level]?.beat ?? 'done'; },

    progress(S) { return S.solved / S.total; },

    tags(S, action) {
      if (action.id === 'wait' || action.id === 'back') return [];
      const level = S.levels[S.level];
      if (!level) return [];
      if (action.big === level.big && action.small === level.small) return ['knowledge:sum-diff'];
      const mistake = misconception(level);
      if (mistake && action.big === mistake.big) return [`${mistake.rule}:violate`, 'K4:violate'];
      return ['K4:violate'];
    },

    env: {
      observe(S) {
        const level = S.levels[S.level];
        if (!level) {
          return { level: S.total, total: S.total, sum: 0, diff: 0, mode: 'done', solved: S.solved, mistakes: S.mistakes, done: true };
        }
        return {
          level: level.index,
          total: S.total,
          sum: level.sum,
          diff: level.diff,
          mode: level.mode,
          solved: S.solved,
          mistakes: S.mistakes,
          done: false,
        };
      },
      task() { return {}; },
      setup() {},
      verify(S) {
        const outcome = window.GAME_RULES.status(S);
        return { success: outcome === 'won', outcome, score: S.solved };
      },
    },
  };
})();
