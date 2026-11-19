import { existsSync } from "node:fs";
import path from "node:path";

/** True when the set's audio file has been placed in web/public/audio. Server-only. */
export function audioAvailable(audioFile: string): boolean {
  if (audioFile.includes("..")) return false;
  return existsSync(path.join(process.cwd(), "public", "audio", audioFile));
}
