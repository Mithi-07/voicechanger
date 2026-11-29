let ctx;

export async function decodeBlob(blob) {
  ctx ??= new AudioContext();
  return ctx.decodeAudioData(await blob.arrayBuffer());
}