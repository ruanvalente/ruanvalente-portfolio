import "server-only";

import {
  checkedDraftImage,
  normalizeEditorialImage,
} from "@/lib/admin/profile/portrait";
import { seoImageBudget, seoImageSize } from "@/lib/seo-content";

const spec = { ...seoImageSize, budget: seoImageBudget, prefix: "og" };

export async function normalizeSeoImage(file: File) {
  return normalizeEditorialImage(
    Buffer.from(await file.arrayBuffer()),
    file.type,
    spec
  );
}

export function checkedSeoImage(value: unknown, path: string) {
  return checkedDraftImage(value, path, spec);
}
