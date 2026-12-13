// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

import { normalizeProfilePortrait } from "./portrait";
import {
  PROFILE_PORTRAIT_MAX_BYTES,
  PROFILE_UPLOAD_MAX_BYTES,
} from "./portrait-contract";

vi.mock("server-only", () => ({}));

const synthetic = {
  create: {
    width: 720,
    height: 640,
    channels: 3 as const,
    background: "#837462",
  },
};

describe("profile portrait normalization", () => {
  it.each(["jpeg", "png", "webp"] as const)(
    "verifies and normalizes %s",
    async (format) => {
      const input = await sharp(synthetic)
        .withMetadata({ orientation: 6 })
        .toFormat(format)
        .toBuffer();
      const result = await normalizeProfilePortrait(input, `image/${format}`);
      const bytes = Buffer.from(result.base64, "base64");
      expect(result.path).toMatch(/^\/portfolio-profile-[a-f0-9]{32}\.webp$/);
      expect(bytes.length).toBeLessThanOrEqual(PROFILE_PORTRAIT_MAX_BYTES);
      const metadata = await sharp(bytes).metadata();
      expect(metadata).toMatchObject({
        format: "webp",
        width: 460,
        height: 460,
      });
      expect(metadata.orientation).toBeUndefined();
      expect(metadata.exif).toBeUndefined();
      expect(metadata.icc).toBeUndefined();
      expect(await normalizeProfilePortrait(input, `image/${format}`)).toEqual(
        result
      );
    }
  );

  it("rejects disguised media before storing or decoding unsupported formats", async () => {
    const png = await sharp(synthetic).png().toBuffer();
    await expect(
      normalizeProfilePortrait(png, "image/jpeg")
    ).rejects.toMatchObject({ code: "type" });
    for (const text of [
      "<svg xmlns='http://www.w3.org/2000/svg'/>",
      "<!DOCTYPE html><title>fixture</title>",
    ]) {
      await expect(
        normalizeProfilePortrait(Buffer.from(text), "image/png")
      ).rejects.toMatchObject({ code: "type" });
    }
  });

  it("rejects excessive size and invalid dimensions", async () => {
    await expect(
      normalizeProfilePortrait(
        Buffer.alloc(PROFILE_UPLOAD_MAX_BYTES + 1),
        "image/jpeg"
      )
    ).rejects.toMatchObject({ code: "size" });
    const small = await sharp({ create: { ...synthetic.create, width: 459 } })
      .jpeg()
      .toBuffer();
    await expect(
      normalizeProfilePortrait(small, "image/jpeg")
    ).rejects.toMatchObject({ code: "dimensions" });
  });
});
