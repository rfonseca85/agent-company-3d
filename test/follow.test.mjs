import test from 'node:test'; import assert from 'node:assert/strict'
import { inProgress, newOnes, whichRequest, turn, newFocus, smooth, TURN, PARTY } from '../web/src/follow.js'
const team = [{ id: 'clara', assistant: 1 }, { id: 'da', director: 1, dept: 'a' }, { id: 'a1', dept: 'a' }, { id: 'a2', dept: 'a' }, { id: 'db', director: 1, dept: 'b' }, { id: 'b1', dept: 'b' }]
const snapshot = (requests, tasks, n = 2) => ({ company: { depts: [{ id: 'a' }, { id: 'b' }].slice(0, n) }, team, requests, tasks: tasks.map((t, i) => ({ id: 't' + i, source: 'request', state: 'work', since: i, ...t })) })
const Q = o => ({ id: 'q', title: 'Site', state: 'work', since: 1, parts: [], dept: 'a', ...o }), who = f => inProgress(f)[0].people.map(g => `${g.id}@${g.where}`)
test('the camera goes from the director to the team and up to the owner with the delivery', () => {
  assert.deepEqual(who(snapshot([Q()], [{ request: 'q', person: 'da', phase: 'plan' }])), ['da@a'])
  assert.deepEqual(who(snapshot([Q()], [{ request: 'q', person: 'da', state: 'free' }, { request: 'q', person: 'a1' }, { request: 'q', person: 'a2' }, { request: 'another', person: 'b1' }])), ['a1@a', 'a2@a'])
  const end = [{ request: 'q', person: 'a1', state: 'ready' }, { request: 'q', person: 'da', state: 'waiting', phase: 'delivery' }]; assert.deepEqual(who(snapshot([Q({ state: 'you' })], end)), ['da@ceo']); assert.equal(inProgress(snapshot([Q({ state: 'you' })], end))[0].you, true)
  assert.deepEqual(who(snapshot([Q({ state: 'you' })], end, 1)), ['da@a']); assert.deepEqual(who(snapshot([Q({ state: 'you', since: 9 }), Q({ id: 'z' })], end)), ['da@a'])
})
test('a request with several departments is one request, seen floor by floor', () => {
  const f = snapshot([Q({ general: 1, dept: null }), Q({ id: 'f1', parentReq: 'q', dept: 'b' }), Q({ id: 'f2', parentReq: 'q' })], [{ request: 'f1', person: 'b1' }, { request: 'f2', person: 'a1' }]); assert.equal(inProgress(f).length, 1); assert.deepEqual(who(f), ['a1@a', 'b1@b'])
  assert.deepEqual(who(snapshot([Q({ general: 1, dept: null })], [])), ['clara@ceo'])
})
test('while Clara reviews a delivery the camera is with her', () => assert.deepEqual(who(snapshot([Q({ state: 'clara' })], [{ request: 'q', person: 'da' }, { target: 't0', person: 'clara', phase: 'review' }])), ['clara@ceo']))
test('chats of the apps can be followed too, with their helpers; finished work cannot', () => {
  const f = snapshot([Q({ state: 'done' }), Q({ id: 'p', state: 'idle' })], [{ source: 'app', person: 'a1', title: 'Menu' }, { source: 'app', parentId: 't0', person: 'a2' }, { source: 'app', person: 'b1', state: 'ready' }]); assert.deepEqual(inProgress(f).map(k => k.title), ['Menu']); assert.deepEqual(who(f), ['a1@a', 'a2@a']); assert.deepEqual(inProgress({ company: null }), [])
  assert.deepEqual(inProgress(snapshot([], [{ source: 'app', person: null }]))[0].people, [])
})
test('it stays with the chosen request and only moves on when nobody works on it', () => {
  assert.equal(whichRequest([{ id: 'chat', app: true }], 'v'), null); assert.equal(whichRequest([{ id: 'chat', app: true }], null).id, 'chat')
  const l = [{ id: 'n' }, { id: 'v' }]; assert.equal(whichRequest(l, 'v').id, 'v'); assert.equal(whichRequest(l, null).id, 'n'); l[1].you = true; assert.equal(whichRequest(l, 'v').id, 'n'); l[0].you = true; assert.equal(whichRequest(l, 'v').id, 'v'); assert.equal(whichRequest([], 'v'), null)
})
test('it waits for the end of the work, takes turns and never jumps at every update', () => {
  const s = newFocus(), g = (...l) => l.map(id => ({ id })); assert.equal(turn(s, g('a'), .1), 'a'); assert.equal(turn(s, g('a'), 99), 'a'); assert.equal(turn(s, g('b'), PARTY - 1), 'a'); assert.equal(turn(s, g('b'), 1), 'b'); assert.equal(turn(s, [], 99), 'b'); assert.equal(turn(s, g('c'), .1, false), 'c')
  const r = newFocus(), v = []; for (let i = 0; i < TURN * 6; i++) { const q = turn(r, g('a', 'b', 'c'), 1); if (v.at(-1) != q) v.push(q) } assert.deepEqual(v.slice(0, 6), ['a', 'b', 'c', 'a', 'b', 'c'])
})
test('the movement starts slowly, arrives and does not overshoot', () => { const o = {}; let x = 0, before = 0, steps = []; for (let i = 0; i < 240; i++) { x = smooth(x, 10, o, 'x', 1 / 60); steps.push(x - before); before = x; assert.ok(x <= 10.0001) } assert.ok(steps[0] < steps[15]); assert.ok(Math.abs(x - 10) < .01) })
test('each new request of the owner is noticed once; chats, the schedule and old requests are not', () => {
  const s = { home: null, seenIds: new Set() }, k = (id, o = {}) => ({ id, since: 0, ...o }), h = 1e6; assert.equal(newOnes(s, undefined, []), null); assert.equal(newOnes(s, 'e', [k('old', { you: true })], h), null); assert.equal(newOnes(s, 'e', [k('a'), k('old')], h), 'a'); assert.equal(newOnes(s, 'e', [k('a'), k('old')], h), null)
  assert.equal(newOnes(s, 'e', [k('c', { app: true }), k('g', { schedule: true })], h), null); assert.equal(newOnes(s, 'e2', [k('z', { you: true, since: h - 2e3 }), k('y', { you: true })], h), 'z'); assert.equal(newOnes(s, 'e2', [k('y')], h), null); assert.equal(newOnes(s, 'e3', [k('w')], h), 'w')
})
