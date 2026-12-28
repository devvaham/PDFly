/**
 * Grows a JPEG to at least `minBytes` by adding comment segments after the
 * start marker. The picture is untouched; some forms reject a file for being
 * too small, and a 140x60 signature cannot reach 10 KB on pixels alone.
 */
export function padJpeg(jpeg: Uint8Array, minBytes: number): Uint8Array {
  if (jpeg.length >= minBytes || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const segments: Uint8Array[] = [];
  for (let need = minBytes - jpeg.length; need > 0; ) {
    const data = Math.max(1, Math.min(need - 4, 65533));
    const segment = new Uint8Array(data + 4).fill(0x20);
    segment.set([0xff, 0xfe, (data + 2) >> 8, (data + 2) & 0xff]);
    segments.push(segment);
    need -= segment.length;
  }
  const out = new Uint8Array(jpeg.length + segments.reduce((n, s) => n + s.length, 0));
  out.set(jpeg.subarray(0, 2));
  let at = 2;
  for (const segment of segments) {
    out.set(segment, at);
    at += segment.length;
  }
  out.set(jpeg.subarray(2), at);
  return out;
}
