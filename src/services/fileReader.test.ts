import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arrayBufferToBase64,
  inferMediaMimeType,
  normalizeBaseMime,
  readFileAsDataUrlSafe,
  readFileAsTextSafe,
} from './fileReader';

test('normalizeBaseMime strips codec suffixes and normalizes image/jpg', () => {
  assert.equal(normalizeBaseMime('video/webm; codecs="vp8, opus"'), 'video/webm');
  assert.equal(normalizeBaseMime('image/jpg'), 'image/jpeg');
  assert.equal(normalizeBaseMime('IMAGE/PNG; charset=binary'), 'image/png');
  assert.equal(normalizeBaseMime(''), '');
});

test('inferMediaMimeType handles Android empty MIME and application/octet-stream via file extension', () => {
  assert.deepEqual(inferMediaMimeType('IMG_20261213.JPG', '', 'image'), {
    valid: true,
    mimeType: 'image/jpeg',
  });
  assert.deepEqual(inferMediaMimeType('mechanism.webp', 'application/octet-stream', 'image'), {
    valid: true,
    mimeType: 'image/webp',
  });
  assert.deepEqual(inferMediaMimeType('lab_clip.mov', '', 'video'), {
    valid: true,
    mimeType: 'video/quicktime',
  });
  assert.deepEqual(inferMediaMimeType('clip.webm', 'video/webm;codecs=vp9', 'video'), {
    valid: true,
    mimeType: 'video/webm',
  });
  assert.deepEqual(inferMediaMimeType('notes.pdf', 'application/pdf', 'image'), {
    valid: false,
    mimeType: 'application/pdf',
  });
  assert.deepEqual(inferMediaMimeType('stereolab-backup.json', 'text/plain', 'json'), {
    valid: true,
    mimeType: 'application/json',
  });
});

test('arrayBufferToBase64 and readFileAsDataUrlSafe encode bytes accurately without crashing', async () => {
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const b64 = arrayBufferToBase64(bytes.buffer);
  assert.equal(b64, Buffer.from(bytes).toString('base64'));

  const blob = new Blob([bytes], { type: '' });
  const dataUrl = await readFileAsDataUrlSafe(blob, 'image/png');
  assert.equal(dataUrl, `data:image/png;base64,${b64}`);
});

test('readFileAsDataUrlSafe rejects 0-byte files cleanly', async () => {
  const emptyBlob = new Blob([], { type: 'image/jpeg' });
  await assert.rejects(
    () => readFileAsDataUrlSafe(emptyBlob, 'image/jpeg'),
    /empty \(0 bytes\)/i,
  );
});

test('readFileAsTextSafe strips UTF-8 BOM from exported JSON backups', async () => {
  const bomJson = '\uFEFF{"version":1,"molecules":[]}';
  const blob = new Blob([bomJson], { type: 'application/json' });
  const text = await readFileAsTextSafe(blob);
  assert.equal(text, '{"version":1,"molecules":[]}');
  assert.deepEqual(JSON.parse(text), { version: 1, molecules: [] });
});
