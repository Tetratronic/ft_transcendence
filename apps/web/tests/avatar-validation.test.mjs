import assert from "node:assert/strict";
import test from "node:test";
import {
  AVATAR_IMAGE_RULES,
  validateAvatarFile,
  validateAvatarFileMeta,
} from "../lib/avatar-validation.ts";

function makeBytes(prefix, totalLength = 16) {
  const bytes = new Uint8Array(totalLength);
  bytes.set(prefix, 0);
  return bytes;
}

const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0];
const GIF89A_HEADER = Array.from("GIF89a", (ch) => ch.charCodeAt(0));
const WEBP_HEADER = [
  ...Array.from("RIFF", (ch) => ch.charCodeAt(0)),
  0x00,
  0x00,
  0x00,
  0x00,
  ...Array.from("WEBP", (ch) => ch.charCodeAt(0)),
];

test("accepts valid JPG, JPEG, PNG, WebP, and GIF files up to 4 MB", async () => {
  const cases = [
    new File([makeBytes(JPEG_HEADER)], "avatar.jpg", { type: "image/jpeg" }),
    new File([makeBytes(JPEG_HEADER)], "AVATAR.JPEG", { type: "image/jpeg" }),
    new File([makeBytes(PNG_HEADER)], "avatar.png", { type: "image/png" }),
    new File([makeBytes(WEBP_HEADER)], "avatar.webp", { type: "image/webp" }),
    new File([makeBytes(GIF89A_HEADER)], "avatar.gif", { type: "image/gif" }),
  ];

  for (const file of cases) {
    assert.equal(validateAvatarFileMeta(file), null, `meta failed for ${file.name}`);
    assert.equal(await validateAvatarFile(file), null, `full validation failed for ${file.name}`);
  }
});

test("rejects unsupported MIME types and mismatched extensions", async () => {
  const svg = new File(["<svg></svg>12345"], "logo.svg", { type: "image/svg+xml" });
  const wrongExt = new File([makeBytes(PNG_HEADER)], "photo.jpg", { type: "image/png" });
  const noExt = new File([makeBytes(PNG_HEADER)], "photo", { type: "image/png" });
  const hiddenDotOnly = new File([makeBytes(PNG_HEADER)], ".png", { type: "image/png" });

  for (const file of [svg, wrongExt, noExt, hiddenDotOnly]) {
    assert.match(validateAvatarFileMeta(file) ?? "", /Invalid image type or extension/);
    assert.match((await validateAvatarFile(file)) ?? "", /Invalid image type or extension/);
  }
});

test("rejects files larger than 4 MB", async () => {
  assert.equal(AVATAR_IMAGE_RULES.maxMb, 4);
  assert.equal(AVATAR_IMAGE_RULES.maxBytes, 4 * 1024 * 1024);

  const tooBig = new File([makeBytes(PNG_HEADER, AVATAR_IMAGE_RULES.maxBytes + 1)], "big.png", {
    type: "image/png",
  });
  assert.match((await validateAvatarFile(tooBig)) ?? "", /4 MB or smaller/);
});

test("rejects files with spoofed or truncated magic bytes", async () => {
  const spoofedPng = new File(["not actually a png file"], "fake.png", { type: "image/png" });
  const pngAsJpg = new File([makeBytes(PNG_HEADER)], "wrong-bytes.jpg", { type: "image/jpeg" });
  const tooShort = new File([new Uint8Array([0xff, 0xd8, 0xff])], "tiny.jpg", {
    type: "image/jpeg",
  });

  for (const file of [spoofedPng, pngAsJpg, tooShort]) {
    assert.match((await validateAvatarFile(file)) ?? "", /not a valid image/);
  }
});
