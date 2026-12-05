export function passwordOK(value: unknown): value is string {
  return typeof value === "string" && value.length >= 12 && value.length <= 256;
}
export function sessionOK(session: any, credential: any, now: number): boolean {
  return !!credential && !!session && typeof session.exp === "number" && Number.isFinite(session.exp)
    && session.exp > now && (session.version ?? "legacy") === (credential.sessionVersion ?? "legacy");
}
// Coarse signature checks, not a full decoder or malware scanner.
export function mediaType(bytes: Uint8Array, declared: string): string | null {
  const ascii = (offset: number, value: string) => value.split("").every((ch, i) => bytes[offset + i] === ch.charCodeAt(0));
  const match = (...head: number[]) => head.every((v, i) => bytes[i] === v);
  if (declared === "image/png" && match(137,80,78,71,13,10,26,10)) return declared;
  if (declared === "image/jpeg" && match(255,216,255)) return declared;
  if (declared === "image/webp" && ascii(0,"RIFF") && ascii(8,"WEBP")) return declared;
  if (declared === "image/gif" && (ascii(0,"GIF87a") || ascii(0,"GIF89a"))) return declared;
  if (declared === "image/avif" && ascii(4,"ftyp") && (ascii(8,"avif") || ascii(8,"avis"))) return declared;
  if (declared === "video/webm" && match(26,69,223,163)) return declared;
  if (["video/mp4", "video/quicktime"].includes(declared) && ascii(4,"ftyp")) return declared;
  return null;
}
