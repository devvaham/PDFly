/** Re-encode a photo as JPEG, at most 1600px wide, centre-cropped to `aspect` when one is given. */
export async function toJpeg(file: File, aspect?: number): Promise<Uint8Array> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`This browser cannot open ${file.name}. Use a JPG, PNG or WebP photo.`);
  }
  const want = aspect ?? bitmap.width / bitmap.height;
  const sw = Math.min(bitmap.width, bitmap.height * want);
  const sh = sw / want;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(Math.min(sw, 1600));
  canvas.height = Math.round(canvas.width / want);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error(`Could not prepare ${file.name}. Try a smaller photo.`);
  return new Uint8Array(await blob.arrayBuffer());
}
