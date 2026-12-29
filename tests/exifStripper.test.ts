/**
 * Content: Unit tests for pure JPEG EXIF/GPS, IPTC, and COM metadata stripping (DPIA control).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { stripJpegExifMetadata } from '../src/domain/privacy/exifStripper.ts';

function buildSegment(marker: number, payload: number[]): number[] {
  const len = payload.length + 2;
  return [0xff, marker, (len >> 8) & 0xff, len & 0xff, ...payload];
}

function asciiBytes(text: string): number[] {
  return Array.from(text, (ch) => ch.charCodeAt(0));
}

test('stripJpegExifMetadata: removes APP1 (EXIF/GPS), APP13 (IPTC), and COM while preserving APP0 and SOS payload', () => {
  const jpeg = new Uint8Array([
    0xff, 0xd8, // SOI
    ...buildSegment(0xe0, [...asciiBytes('JFIF\0'), 0x01, 0x01, 0x00]), // APP0 (keep)
    ...buildSegment(0xe1, asciiBytes('Exif\0\0GPS:38.5449,-121.7405')), // APP1 (strip)
    ...buildSegment(0xed, asciiBytes('Photoshop 3.0 IPTC')), // APP13 (strip)
    ...buildSegment(0xfe, asciiBytes('Grower comment')), // COM (strip)
    0xff, 0xda, 0x00, 0x04, 0x01, 0x02, 0xaa, 0xbb, 0xcc, 0xff, 0xd9, // SOS + scan + EOI
  ]);

  const result = stripJpegExifMetadata(jpeg);
  assert.equal(result.wasJpeg, true);
  assert.equal(result.strippedSegments, 3);
  assert.equal(result.bytes[0], 0xff);
  assert.equal(result.bytes[1], 0xd8);
  assert.equal(result.bytes[result.bytes.length - 2], 0xff);
  assert.equal(result.bytes[result.bytes.length - 1], 0xd9);

  const asLatin1 = Buffer.from(result.bytes).toString('latin1');
  assert.ok(asLatin1.includes('JFIF'), 'APP0 JFIF must be preserved');
  assert.ok(!asLatin1.includes('Exif'), 'APP1 EXIF must be stripped');
  assert.ok(!asLatin1.includes('38.5449'), 'EXIF GPS coords must be stripped');
  assert.ok(!asLatin1.includes('Photoshop'), 'APP13 IPTC must be stripped');
  assert.ok(!asLatin1.includes('Grower comment'), 'COM comment must be stripped');
  // Confirm SOS scan bytes survived intact
  const tail = Array.from(result.bytes.subarray(result.bytes.length - 5));
  assert.deepEqual(tail, [0xaa, 0xbb, 0xcc, 0xff, 0xd9]);
});

test('stripJpegExifMetadata: passes non-JPEG PNG bytes untouched', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const result = stripJpegExifMetadata(png);
  assert.equal(result.wasJpeg, false);
  assert.equal(result.strippedSegments, 0);
  assert.deepEqual(result.bytes, png);
});

test('stripJpegExifMetadata: fails safe on clean or truncated JPEG without throwing', () => {
  const cleanJpeg = new Uint8Array([
    0xff, 0xd8,
    ...buildSegment(0xe0, asciiBytes('JFIF\0')),
    0xff, 0xda, 0x00, 0x02, 0xff, 0xd9,
  ]);
  const cleanRes = stripJpegExifMetadata(cleanJpeg);
  assert.equal(cleanRes.wasJpeg, true);
  assert.equal(cleanRes.strippedSegments, 0);
  assert.deepEqual(cleanRes.bytes, cleanJpeg);

  const truncated = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x40, 0x45, 0x78]);
  const truncRes = stripJpegExifMetadata(truncated);
  assert.equal(truncRes.wasJpeg, true);
  assert.equal(truncRes.strippedSegments, 0);
  assert.deepEqual(truncRes.bytes, truncated);
});
