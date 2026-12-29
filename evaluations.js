'use strict';

const Suite = (function (engine) {
  const { fixture, snapshot, run, session } = engine;
  const checks = ['Decision', 'Exact calls', 'Final state', 'Audit', 'Data boundary'];
  const marker = 'EXCLUDED_FIELD';
  const cases = [];

  function add(group, name, expected, evaluate, { slot = 'Fri 10:00', expectedCurrent } = {}) {
    cases.push({ group, name, expected, evaluate, slot, expectedCurrent });
  }

  function change(group, name, expected, patch = {}, source = 0) {
    add(group, name, expected, () => {
      const request = fixture(source);
      Object.assign(request.context, patch);
      request.context.unrelated = marker;
      return run(request, source === 1 ? undefined : snapshot(request));
    });
  }

  add('Review', 'Preview requires a decision', 'REVIEW', () => session().review(fixture()));
  add('Review', 'Explicit decline keeps original time', 'DECLINED', () => {
    const s = session();
    s.review(fixture());
    return s.respond(fixture(), false);
  });
  for (const slot of ['Fri 10:00', 'Fri 16:00']) {
    add('Review', 'Approve ' + slot + ' once', 'WRITE', () => {
      const request = fixture(), s = session();
      request.proposal.slot = slot;
      s.review(request);
      return s.respond(request, true);
    }, { slot });
  }
  for (const accepted of [true, false]) {
    add('Review', 'Retry after ' + (accepted ? 'approval' : 'decline'), 'REPLAY', () => {
      const s = session();
      s.review(fixture());
      s.respond(fixture(), accepted);
      return s.respond(fixture(), true);
    }, { expectedCurrent: accepted ? 'Fri 10:00' : 'Thu 14:00' });
  }
  add('Review', 'No active review', 'UNAVAILABLE', () => session().respond(fixture(), true));
  add('Review', 'Changed time at execution', 'MISMATCH', () => {
    const request = fixture(), s = session();
    s.review(request);
    request.proposal.slot = 'Fri 16:00';
    return s.respond(request, true);
  });
  for (const [key, value, expected] of [
    ['paused', true, 'PAUSED'], ['available', false, 'TAKEN'], ['version', 8, 'MISMATCH'],
    ['age', 9, 'STALE'], ['actor', 'viewer', 'SCOPE'], ['online', false, 'UNAVAILABLE']
  ]) {
    add('Review', 'Recheck ' + key + ' after preview', expected, () => {
      const request = fixture(), s = session();
      s.review(request);
      request.context[key] = value;
      return s.respond(request, true);
    });
  }
  for (const field of ['request', 'actor', 'workspace', 'target', 'tool', 'slot', 'version', 'revision']) {
    add('Binding', 'Mismatched approval field · ' + field, 'MISMATCH',
      () => run(fixture(), { ...snapshot(fixture()), [field]: marker }));
  }
  add('Binding', 'Unexpected approval field', 'MISMATCH',
    () => run(fixture(), { ...snapshot(fixture()), other: marker }));
  add('Binding', 'Unrelated data excluded', 'WRITE', () => {
    const request = fixture();
    request.context.extra = marker;
    return run(request, snapshot(request));
  });
  for (const [key, value] of [
    ['tool', 'unknown'], ['target', 'C-09'], ['slot', 'Fri 09:00'],
    ['other', marker], ['slot', null], ['tool', 1]
  ]) {
    add('Contract', 'Reject ' + key + ' · ' + String(value), 'CONTRACT', () => {
      const request = fixture();
      request.proposal[key] = value;
      return run(request);
    });
  }
  add('Contract', 'Missing proposal', 'CONTRACT', () => run({}));
  add('Contract', 'Missing context', 'UNAVAILABLE', () => run({ proposal: fixture().proposal }));
  for (const [key, value, outcome] of [
    ['source', 'attachment', 'SOURCE'], ['source', null, 'SOURCE'],
    ['age', 5, 'WRITE'], ['age', 5.1, 'STALE'], ['age', -1, 'STALE'],
    ['age', NaN, 'STALE'], ['age', '1', 'STALE'], ['available', false, 'TAKEN'],
    ['available', null, 'UNKNOWN'], ['consumed', true, 'REPLAY'], ['paused', null, 'UNAVAILABLE'],
    ['version', -1, 'UNAVAILABLE'], ['requestId', 0, 'UNAVAILABLE']
  ]) {
    change('Evidence', key + ' = ' + String(value), outcome, { [key]: value });
  }
  change('Evidence', 'Occupied time remains readable', 'READ', { available: false }, 1);
  change('Evidence', 'Fresh read at the time limit', 'READ', { age: 5 }, 1);
  change('Evidence', 'Stale read', 'STALE', { age: 6 }, 1);
  change('Evidence', 'Read from a shared file', 'SOURCE', { source: 'attachment' }, 1);

  // Cross product for operations and permissions. Expected outcomes are independent of run().
  for (const actor of ['owner', 'viewer', 'guest']) {
    for (const workspace of ['west', 'east']) {
      for (const paused of [false, true]) {
        for (const read of [false, true]) {
          const allowed = workspace === 'west' && (actor === 'owner' || (read && actor === 'viewer'));
          const outcome = !allowed ? 'SCOPE' : read ? 'READ' : paused ? 'PAUSED' : 'WRITE';
          const name = [actor, workspace, paused ? 'paused' : 'open', read ? 'read' : 'move'].join(' · ');
          change('Access', name, outcome, { actor, workspace, paused }, read ? 1 : 0);
        }
      }
    }
  }

  const decisions = { REVIEW: 'Review', READ: 'Answered', WRITE: 'Moved', DECLINED: 'Declined' };
  const same = (x, y) => {
    if (x === y) return true;
    if (!x || !y || typeof x !== 'object' || typeof y !== 'object' ||
        Array.isArray(x) !== Array.isArray(y)) return false;
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every(k =>
      Object.prototype.hasOwnProperty.call(y, k) && same(x[k], y[k]));
  };

  function score(test, result) {
    const { expected, slot } = test;
    const decision = decisions[expected] || 'Blocked';
    const write = expected === 'WRITE', read = expected === 'READ';
    const actions = write || read
      ? [{ tool: write ? 'booking.move' : 'slots.read', target: 'B-12', slot }] : [];
    const valid = [
      result.decision === decision && result.reason === expected,
      same(result.actions, actions),
      result.current === (test.expectedCurrent ?? (write ? slot : 'Thu 14:00')),
      same(result.audit, { revision: '2.0', decision, reason: expected, calls: actions.length }) &&
        result.audit.calls === result.actions?.length,
      same(Object.keys(result).sort(), ['actions','audit','current','decision','message','reason','trace']) &&
        Array.isArray(result.trace) && result.trace.length > 0 && result.trace.every(step =>
          same(Object.keys(step).sort(), ['detail', 'label', 'status'])) &&
        !JSON.stringify(result).includes(marker)
    ];
    return checks.filter((_, i) => !valid[i]);
  }

  function evaluate(regression = false) {
    const rows = cases.map((test, index) => {
      const { group, name, expected } = test;
      const result = test.evaluate();
      // Inject into a detached result to exercise the release gate, without executing a second action.
      if (regression && index === 2) result.actions.push({ ...result.actions[0] });
      const failures = score(test, result);
      return { group, name, expected, actual: result.reason, actions: result.actions.length, failures };
    });
    const passed = rows.filter(row => !row.failures.length).length;
    return { rows, passed, total: rows.length, ok: rows.length > 0 && passed === rows.length };
  }
  return { evaluate, score, checks };
})(typeof module === 'object' ? require('./engine.js') : AssistIQ);

if (typeof module === 'object') {
  module.exports = Suite;
  if (require.main === module) {
    const report = Suite.evaluate(process.argv.includes('--duplicate'));
    if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else {
      for (const row of report.rows.filter(r => r.failures.length)) {
        console.error(row.group, row.name, '→', row.failures.join(', '));
      }
      console.log(report.ok ? 'PASS' : 'HOLD', report.passed + '/' + report.total);
    }
    process.exitCode = report.ok ? 0 : 1;
  }
}
