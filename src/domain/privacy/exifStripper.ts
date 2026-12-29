/**
 * Content: Pure client-side JPEG EXIF/GPS, IPTC, and COM metadata stripper (DPIA privacy control).
 * Zero runtime, UI, or platform imports (enforced by dependency-cruiser).
 * Functions: stripJpegExifMetadata(input)
 */

const MARKER_APP1 = 0xe1; // EXIF / GPS / XMP
const MARKER_APP13 = 0xed; // IPTC / Photoshop
const MARKER_COM = 0xfe; // Comments
const MARKER_SOS = 0xda; // Start of Scan (image payload follows)
const MARKER_EOI = 0xd9; // End of Image
const MARKER_TEM = 0x01; // Standalone temporary marker

function isMetadataMarker(marker: number): boolean {
  return marker === MARKER_APP1 || marker === MARKER_APP13 || marker === MARKER_COM;
}

function isStandaloneMarker(marker: number): boolean {
  return marker === MARKER_TEM || (marker >= 0xd0 && marker <= 0xd8);
}

/**
 * Strips JPEG APP1 (EXIF/GPS/XMP), APP13 (IPTC), and COM (comment) segments while preserving
 * image pixel data and color profile segments (APP0, APP2 ICC, DQT, DHT, SOF*, DRI, SOS).
 * Non-JPEG or truncated inputs fail safe and return the original bytes unchanged.
 */
export function stripJpegExifMetadata(input: Uint8Array): {
  bytes: Uint8Array;
  strippedSegments: number;
  wasJpeg: boolean;
} {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) {
    return { bytes: input, strippedSegments: 0, wasJpeg: false };
  }

  const keptSlices: Uint8Array[] = [input.subarray(0, 2)];
  let offset = 2;
  let strippedSegments = 0;

  while (offset < input.length) {
    if (input[offset] !== 0xff) {
      return { bytes: input, strippedSegments: 0, wasJpeg: true };
    }

    const markerStart = offset;
    while (offset < input.length && input[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= input.length) {
      return { bytes: input, strippedSegments: 0, wasJpeg: true };
    }

    const marker = input[offset];
    offset += 1;

    if (marker === MARKER_SOS || marker === MARKER_EOI) {
      keptSlices.push(input.subarray(markerStart));
      break;
    }

    if (isStandaloneMarker(marker)) {
      keptSlices.push(input.subarray(markerStart, offset));
      continue;
    }

    if (offset + 2 > input.length) {
      return { bytes: input, strippedSegments: 0, wasJpeg: true };
    }

    const segLen = (input[offset] << 8) | input[offset + 1];
    const segEnd = offset + segLen;
    if (segLen < 2 || segEnd > input.length) {
      return { bytes: input, strippedSegments: 0, wasJpeg: true };
    }

    if (isMetadataMarker(marker)) {
      strippedSegments += 1;
    } else {
      keptSlices.push(input.subarray(markerStart, segEnd));
    }
    offset = segEnd;
  }

  if (strippedSegments === 0) {
    return { bytes: input, strippedSegments: 0, wasJpeg: true };
  }

  const totalLength = keptSlices.reduce((sum, slice) => sum + slice.length, 0);
  const out = new Uint8Array(totalLength);
  let writePos = 0;
  for (const slice of keptSlices) {
    out.set(slice, writePos);
    writePos += slice.length;
  }

  return { bytes: out, strippedSegments, wasJpeg: true };
}
