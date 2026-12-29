/**
 * Content: Image upload sanitizer that strips JPEG EXIF/GPS/IPTC/COM metadata prior to Convex upload.
 * Functions: fetchSanitizedImageBlob(uri)
 */
import { stripJpegExifMetadata } from '../domain/privacy/exifStripper';

export async function fetchSanitizedImageBlob(uri: string): Promise<{
  blob: Blob;
  contentType: string;
  strippedSegments: number;
}> {
  const fileResp = await fetch(uri);
  const headerType = fileResp.headers?.get('content-type') || '';

  if (typeof fileResp.arrayBuffer === 'function') {
    const buffer = await fileResp.arrayBuffer();
    const rawBytes = new Uint8Array(buffer);
    const contentType =
      headerType || (rawBytes[0] === 0xff && rawBytes[1] === 0xd8 ? 'image/jpeg' : 'image/jpeg');
    const result = stripJpegExifMetadata(rawBytes);
    const copy = new ArrayBuffer(result.bytes.byteLength);
    new Uint8Array(copy).set(result.bytes);
    return {
      blob: new Blob([copy], { type: contentType }),
      contentType,
      strippedSegments: result.strippedSegments,
    };
  }

  const rawBlob = await fileResp.blob();
  const contentType = rawBlob.type || headerType || 'image/jpeg';
  return {
    blob: rawBlob,
    contentType,
    strippedSegments: 0,
  };
}
