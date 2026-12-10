import test from 'node:test';
import assert from 'node:assert/strict';
import {
  constantTimeStringEqual,
  decryptSecret,
  encryptSecret,
  hashPassword,
  maskSecret,
  verifyPassword,
} from './cryptoUtils';

test('AES-256-GCM encrypts and decrypts Gmail App Password cleanly', () => {
  const secret = 'test-server-encryption-key-32chars!';
  const appPassword = 'abcd efgh ijkl mnop';
  const encrypted = encryptSecret(appPassword, secret);

  assert.notEqual(encrypted.ciphertext, appPassword);
  assert.ok(encrypted.iv.length > 0);
  assert.ok(encrypted.tag.length > 0);

  const decrypted = decryptSecret(encrypted, secret);
  assert.equal(decrypted, appPassword);
});

test('maskSecret hides everything except final 4 characters', () => {
  assert.equal(maskSecret('abcdefghijklmnop'), '•••• •••• •••• mnop');
  assert.equal(maskSecret('1234'), '••••');
});

test('scrypt password hashing verifies matching password and rejects wrong password', () => {
  const hash = hashPassword('StrongAdminPass!2026');
  assert.equal(verifyPassword('StrongAdminPass!2026', hash), true);
  assert.equal(verifyPassword('WrongPassword', hash), false);
  assert.equal(constantTimeStringEqual('admin@zpg.in', 'admin@zpg.in'), true);
  assert.equal(constantTimeStringEqual('admin@zpg.in', 'other@zpg.in'), false);
});
