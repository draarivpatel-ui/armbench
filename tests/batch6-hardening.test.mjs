import test from 'node:test';
import assert from 'node:assert/strict';

async function loadModule(rel) {
  const ns = await import(new URL(rel, import.meta.url));
  return ns.default ?? ns;
}

const M = await loadModule('../js/bench-lab.js');

function cellValue(s) {
  return s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1).replace(/""/g, '"') : s;
}

test('batch6 csv escaping neutralizes hidden formula prefixes', () => {
  const fn = M.csvEscape;
  for (const hostile of ['=1', ' =1', '\u200b=1', '\ufeff=1', '\u00a0=1', '\t=1', '\t123', '\r=1', '+cmd', '@SUM(1)', '  -42x']) {
    assert.equal(cellValue(fn(hostile)).startsWith("'"), true, JSON.stringify(hostile));
  }
  assert.equal(fn('\r=1').startsWith('"') && fn('\r=1').endsWith('"'), true, 'carriage return cell stays quoted');
  assert.equal(fn('-42'), '-42');
  assert.equal(cellValue(fn('  -42')).startsWith("'"), true);
});

test('batch6 canonical JSON keeps dangerous keys as data', () => {
  const hostile = JSON.parse('{"a":1,"__proto__":{"polluted":true},"constructor":{"x":2},"prototype":{"y":3}}');
  const text = M.canonicalJson(hostile);
  assert.equal(text.includes('"__proto__"'), true);
  assert.equal(text.includes('"constructor"'), true);
  assert.equal({}.polluted, undefined);
});

test('batch6 canonical JSON rejects cycles and deep hostile input before stack overflow', () => {
  const direct = { x: 1 };
  direct.self = direct;
  assert.throws(() => M.canonicalJson(direct), /cyclic/);
  const a = { name: 'a' };
  const b = { name: 'b', a };
  a.b = b;
  assert.throws(() => M.canonicalJson(a), /cyclic/);
  let deep = { end: true };
  for (let i = 0; i < 90; i++) deep = { next: deep };
  assert.throws(() => M.canonicalJson(deep), /depth/);
  const shared = { x: 1 };
  assert.doesNotThrow(() => M.canonicalJson({ a: shared, b: shared }), 'repeated non-cyclic references stay data');
});

test('batch6 pareto frontier treats prototype names as ordinary ids without pollution', () => {
  const entries = [
    { id: '__proto__', opsPerSec: 1, accuracyPct: 1 },
    { id: 'constructor', opsPerSec: 2, accuracyPct: 2 },
    { id: 'prototype', opsPerSec: 0, accuracyPct: 0 },
  ];
  const r = M.paretoFrontier(entries, ['opsPerSec', 'accuracyPct']);
  assert.deepEqual(r.frontierIds, ['constructor']);
  assert.equal(r.dominance.constructor.includes('__proto__'), true);
  assert.equal(r.dominance.constructor.includes('prototype'), true);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(r.dominance, '__proto__'), true,
    'a hostile id must be stored as data rather than changing the result object prototype');
});

test('batch6 bookmark base64url rejects non-canonical trailing bits and malformed utf8', () => {
  assert.equal(M.b64urlDecode('YQ'), 'a');
  assert.equal(M.b64urlDecode('YR'), null, 'one byte encoding with nonzero pad bits');
  assert.equal(M.b64urlDecode('YWE'), 'aa');
  assert.equal(M.b64urlDecode('YWF'), null, 'two byte encoding with nonzero pad bits');
  const overlong = Buffer.from([0xc1, 0xbb]).toString('base64url');
  assert.equal(M.b64urlDecode(overlong), null, 'overlong UTF-8 must not become a bookmark payload');
  const surrogate = Buffer.from([0xed, 0xa0, 0x80]).toString('base64url');
  assert.equal(M.b64urlDecode(surrogate), null, 'UTF-8 surrogate halves are invalid scalar values');
});

test('batch6 utf8 encoding replaces lone surrogates with the Unicode replacement character', () => {
  assert.deepEqual(M.utf8Bytes('\ud800'), [0xef, 0xbf, 0xbd]);
  assert.deepEqual(M.utf8Bytes('\udc00'), [0xef, 0xbf, 0xbd]);
  assert.deepEqual(M.utf8Bytes('\ud800\udc00'), [0xf0, 0x90, 0x80, 0x80]);
});

test('batch6 roofline achieved ops scale by the pixels processed in each timed pass', () => {
  const roofs = { memoryBytesPerSec: 1e12, computeOpsPerSec: 1e12 };
  const pos = M.rooflinePosition('grayscale', 10, roofs, 100);
  assert.equal(pos.achievedOpsPerSec, 10 * 100 * 7);
  assert.equal(pos.pixelsPerOp, 100);
  assert.throws(() => M.rooflinePosition('grayscale', 10, roofs, 0), RangeError);
  assert.throws(() => M.rooflinePosition('grayscale', 10, roofs, Number.NaN), RangeError);
});
