/**
 * Shared avatar upload validation matching the backend avatar module
 * (`apps/api/src/avatar/image-upload.decorator.ts` & `avatar.service.ts`).
 */

export const ALLOWED_AVATAR_MIME_TYPES: Record<string, readonly string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
};

export const AVATAR_IMAGE_RULES = {
  maxMb: 4,
  maxBytes: 4 * 1024 * 1024,
  allowedMimeTypes: ALLOWED_AVATAR_MIME_TYPES,
  allowedTypes: Object.keys(ALLOWED_AVATAR_MIME_TYPES) as readonly string[],
  allowedExtensions: Object.values(ALLOWED_AVATAR_MIME_TYPES).flat() as readonly string[],
  accept: Object.keys(ALLOWED_AVATAR_MIME_TYPES).join(","),
  hint: "JPG, PNG, WebP, or GIF. 4 MB maximum.",
} as const;

function getFileExtension(filename: string): string {
  const slash = Math.max(filename.lastIndexOf("/"), filename.lastIndexOf("\\"));
  const base = slash === -1 ? filename : filename.slice(slash + 1);
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot).toLowerCase();
}

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = "";
  for (let i = start; i < end; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

/** Checks the first 12 bytes of a file against the backend's magic-byte rules. */
export function hasValidAvatarSignature(mimeType: string, bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === "image/gif") {
    const header = readAscii(bytes, 0, 6);
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mimeType === "image/webp") {
    return readAscii(bytes, 0, 4) === "RIFF" && readAscii(bytes, 8, 12) === "WEBP";
  }
  return false;
}

/** Synchronous metadata check: MIME type, matching file extension, and max file size. */
export function validateAvatarFileMeta(file: File): string | null {
  const ext = getFileExtension(file.name);
  const allowedExts = ALLOWED_AVATAR_MIME_TYPES[file.type];

  if (!allowedExts || !allowedExts.includes(ext)) {
    return "Invalid image type or extension. Allowed types: jpg, jpeg, png, webp, gif.";
  }

  if (file.size > AVATAR_IMAGE_RULES.maxBytes) {
    return `The image must be ${AVATAR_IMAGE_RULES.maxMb} MB or smaller.`;
  }

  return null;
}

/** Full avatar validation matching backend multer filter, size limit, and magic-byte check. */
export async function validateAvatarFile(file: File): Promise<string | null> {
  const metaError = validateAvatarFileMeta(file);
  if (metaError) return metaError;

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!hasValidAvatarSignature(file.type, bytes)) {
    return "File content is not a valid image.";
  }

  return null;
}
