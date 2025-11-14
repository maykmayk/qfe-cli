import fs from "fs-extra";
import path from "path";

export async function ensureDirStructure(base: string, subdirs: string[]) {
  for (const dir of subdirs) {
    const target = path.join(base, dir);
    if (!fs.existsSync(target)) await fs.mkdir(target, { recursive: true });
  }
}