import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import {
  createOwnerToken,
  extractBearerToken,
  hashPasscode,
  verifyHashedPasscode,
  verifyOwnerToken,
  verifyPlaintextPasscodeConstantTime,
} from './ownerAuth.ts';

test('hashPasscode and verifyHashedPasscode verify exact match and reject wrong passcode', () => {
  const stored = hashPasscode('sample-secret-12345678');
  assert.equal(stored.salt.length, 32);
  assert.equal(stored.hash.length, 128);
  assert.equal(verifyHashedPasscode('sample-secret-12345678', stored), true);
  assert.equal(verifyHashedPasscode('wrong-passcode', stored), false);
});

test('verifyPlaintextPasscodeConstantTime compares arbitrary length strings accurately', () => {
  assert.equal(verifyPlaintextPasscodeConstantTime('abc12345', 'abc12345'), true);
  assert.equal(verifyPlaintextPasscodeConstantTime('abc12345', 'abc12346'), false);
  assert.equal(verifyPlaintextPasscodeConstantTime('short', 'much-longer-passcode'), false);
});

test('createOwnerToken and verifyOwnerToken validate signatures and expiration', () => {
  const secret = crypto.randomBytes(32);
  const now = 1_700_000_000_000;
  const token = createOwnerToken(secret, 60_000, now);

  assert.equal(verifyOwnerToken(token, secret, now + 10_000), true);
  assert.equal(verifyOwnerToken(token, secret, now + 60_001), false);
  assert.equal(verifyOwnerToken(token, crypto.randomBytes(32), now + 10_000), false);
  assert.equal(verifyOwnerToken(`${token}tampered`, secret, now + 10_000), false);
});

test('extractBearerToken parses valid Bearer header and ignores malformed inputs', () => {
  assert.equal(extractBearerToken('Bearer abc_123.def-456'), 'abc_123.def-456');
  assert.equal(extractBearerToken('Basic abc'), null);
  assert.equal(extractBearerToken('Bearer invalidtoken'), null);
  assert.equal(extractBearerToken(undefined), null);
});
