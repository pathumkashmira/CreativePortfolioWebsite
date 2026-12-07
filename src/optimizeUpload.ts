import { fitImage, IMAGE_PROFILES, isStillPng, MiB, type ImageProfile } from './mediaPolicy';
/** Local conversion only. Never flatten known animated formats or replace a source file. */
export async function optimizePublicImage(file: File, profile: ImageProfile='web'): Promise<File> {
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size>32*MiB) return file;
  let bitmap: ImageBitmap | undefined;
  try {
    if(file.type==='image/png' && !isStillPng(new Uint8Array(await file.slice(0,256*1024).arrayBuffer())))return file;
    bitmap = await createImageBitmap(file);
    const {edge,quality}=IMAGE_PROFILES[profile];
    if(bitmap.width*bitmap.height>40_000_000)return file;
    const {width,height}=fitImage(bitmap.width,bitmap.height,edge);
    if(width===bitmap.width && height===bitmap.height && file.size<160_000)return file;
    const canvas = document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    const ctx=canvas.getContext('2d'); if(!ctx)return file;
    ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,width,height);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality));
    canvas.width=canvas.height=1;
    if(!blob||blob.type!=='image/webp'||(blob.size>=file.size&&width===bitmap.width&&height===bitmap.height))return file;
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:blob.type});
  } catch {return file;} finally {bitmap?.close();}
}
