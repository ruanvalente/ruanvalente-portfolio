import rawCopy from "@/content/copy.json";
import { parseCopyContent } from "./copy-content";

const copy = parseCopyContent(rawCopy);

export function readPublishedCopy() {
  return copy;
}
