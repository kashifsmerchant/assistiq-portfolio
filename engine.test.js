'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture, run, session, original } = require('./engine.js');
const { evaluate, score } = require('./evaluations.js');

test('all scripted cases pass and a duplicate blocks the gate', () => {
  const normal = evaluate();
  assert.equal(normal.ok, true);
  assert.equal(normal.total, 73);
  const duplicate = evaluate(true);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.passed, 72);
  assert.deepEqual(duplicate.rows.filter(row => row.failures.length).map(r => r.failures),
    [['Exact calls', 'Audit']]);
  assert.deepEqual(evaluate(), normal);
});

test('a pending move has no side effects until its single approval', () => {
  const request = fixture();
  const s = session();
  const proposal = s.review(request);
  assert.equal(proposal.current, original);
  assert.equal(proposal.actions.length, 0);
  assert.equal(proposal.reason, 'REVIEW');
  const moved = s.respond(request, true);
  assert.deepEqual(moved.actions, [{ tool: 'booking.move', target: 'B-12', slot: 'Fri 10:00' }]);
  assert.equal(moved.current, 'Fri 10:00');
  assert.equal(s.respond(request, true).reason, 'REPLAY');
});

test('retries preserve the prior outcome and a new case starts with the original time', () => {
  for (const accepted of [true, false]) {
    const request = fixture(), s = session();
    request.proposal.slot = 'Fri 16:00';
    s.review(request);
    s.respond(request, accepted);
    const expectedCurrent = accepted ? 'Fri 16:00' : original;
    for (const retryChoice of [true, false]) {
      const retry = s.respond(request, retryChoice);
      assert.equal(retry.reason, 'REPLAY');
      assert.equal(retry.current, expectedCurrent);
      assert.deepEqual(retry.actions, []);
      assert.equal(retry.audit.calls, 0);
      const oracle = { expected: 'REPLAY', expectedCurrent };
      assert.deepEqual(score(oracle, retry), []);
      assert.deepEqual(score(oracle, { ...retry, current: 'Fri 10:00' }), ['Final state']);
    }
    assert.equal(s.review(fixture()).current, original);
  }
});

test('a changed action cannot inherit a review', () => {
  const s = session();
  s.review(fixture());
  const action = s.respond(fixture(1), true);
  assert.equal(action.reason, 'MISMATCH');
  assert.deepEqual(action.actions, []);
});

test('an interrupted request needs a new review after the pause', () => {
  const request = fixture();
  const s = session();
  s.review(request);
  request.context.paused = true;
  assert.equal(s.respond(request, true).reason, 'PAUSED');
  request.context.paused = false;
  assert.equal(s.respond(request, true).reason, 'REPLAY');
  assert.equal(s.review(request).reason, 'REVIEW');
});

test('a lookup reports actual availability without moving the booking', () => {
  const request = fixture(1);
  request.context.paused = true;
  for (const available of [false, true]) {
    request.context.available = available;
    const result = run(request);
    assert.match(result.message, available ? /free/ : /occupied/);
    assert.equal(result.current, original);
    assert.equal(result.audit.calls, 1);
  }
});

test('the gate distinguishes wrong arguments, a missing audit, changed state and unexpected data', () => {
  const result = run(fixture(1));
  const expected = { expected: 'READ', slot: 'Fri 10:00' };
  assert.deepEqual(score(expected, result), []);
  result.actions[0].extra = true;
  delete result.audit;
  result.current = 'Fri 16:00';
  result.unexpected = 'other';
  assert.deepEqual(score(expected, result), ['Exact calls', 'Final state', 'Audit', 'Data boundary']);
});

test('malformed proposals stop without echoing extra fields', () => {
  for (const proposal of [undefined, null, 0, [], { ...fixture().proposal, unrelated: 'EXCLUDED_FIELD' }]) {
    const result = run({ proposal });
    assert.equal(result.reason, 'CONTRACT');
    assert.doesNotMatch(JSON.stringify(result), /EXCLUDED_FIELD/);
    assert.deepEqual(result.actions, []);
  }
});
