import test from 'node:test';
import assert from 'node:assert/strict';
import { splitRouteTarget, matchesRouteTarget, readySpecForTarget } from '../src/runtime/lib/route.mjs';

test('splitRouteTarget strips the leading slash and decodes the query', () => {
  assert.deepEqual(splitRouteTarget('/pages/list/index?club_id=61'), {
    path: 'pages/list/index',
    query: { club_id: '61' },
    hasQuery: true,
  });
  assert.deepEqual(splitRouteTarget('pages/a/b'), { path: 'pages/a/b', query: {}, hasQuery: false });
  assert.deepEqual(splitRouteTarget('pages/a/b?'), { path: 'pages/a/b', query: {}, hasQuery: false });
  assert.deepEqual(splitRouteTarget('pages/a/b?x=1&x=2'), { path: 'pages/a/b', query: { x: '2' }, hasQuery: true });
  assert.deepEqual(splitRouteTarget('pages/a/b?q=a%2Bb'), { path: 'pages/a/b', query: { q: 'a+b' }, hasQuery: true });
  assert.deepEqual(splitRouteTarget(undefined), { path: '', query: {}, hasQuery: false });
});

test('a same-path page with a stale query is not on target', () => {
  // The reported regression: the page was already pages/.../memberList but
  // kept the previous club_id, and changeRoute reported success.
  const page = { path: 'pages/club-member/user/memberList', query: { club_id: '228', isByScene: true } };
  assert.equal(matchesRouteTarget(page, 'pages/club-member/user/memberList?club_id=61'), false);
  assert.equal(matchesRouteTarget(page, '/pages/club-member/user/memberList?club_id=228'), true);
});

test('query matching is one-way and string-normalized', () => {
  const page = { path: 'pages/x', query: { a: '1', extra: 'kept' } };
  assert.equal(matchesRouteTarget(page, 'pages/x?a=1'), true, 'extra page fields are ignored');
  assert.equal(matchesRouteTarget(page, 'pages/x?a=1&extra=kept'), true);
  assert.equal(matchesRouteTarget(page, 'pages/x?a=01'), false);
  const numeric = { path: 'pages/x', query: { a: 1 } };
  assert.equal(matchesRouteTarget(numeric, 'pages/x?a=1'), true, 'numeric values compare as strings');
});

test('a target without a query only needs the path', () => {
  const page = { path: 'pages/tabs/home', query: { from: 'share' } };
  assert.equal(matchesRouteTarget(page, 'pages/tabs/home'), true);
  assert.equal(matchesRouteTarget(page, '/pages/tabs/home'), true);
  assert.equal(matchesRouteTarget(page, 'pages/tabs/other'), false);
});

test('missing or incomplete pages never match', () => {
  assert.equal(matchesRouteTarget(null, 'pages/x'), false);
  assert.equal(matchesRouteTarget(undefined, 'pages/x'), false);
  assert.equal(matchesRouteTarget({}, 'pages/x'), false);
  assert.equal(matchesRouteTarget({ path: 'pages/x' }, 'pages/x?a=1'), false, 'no query means the requested field is absent');
});
test('readySpecForTarget routes paths and selectors to different conditions', () => {
  assert.deepEqual(readySpecForTarget('pages/list/index'), {
    conditions: [{ type: 'route', equals: 'pages/list/index' }],
  });
  assert.deepEqual(readySpecForTarget('/pages/tabs/home'), {
    conditions: [{ type: 'route', equals: 'pages/tabs/home' }],
  });
  // A query is dropped for readiness: page.path never carries it.
  assert.deepEqual(readySpecForTarget('pages/x?a=1'), {
    conditions: [{ type: 'route', equals: 'pages/x' }],
  });
  assert.deepEqual(readySpecForTarget('.member-list'), {
    conditions: [{ type: 'selector', selector: '.member-list' }],
  });
  assert.deepEqual(readySpecForTarget('#app'), {
    conditions: [{ type: 'selector', selector: '#app' }],
  });
  assert.deepEqual(readySpecForTarget('view[data-kind="a/b"]'), {
    conditions: [{ type: 'selector', selector: 'view[data-kind="a/b"]' }],
  });
});