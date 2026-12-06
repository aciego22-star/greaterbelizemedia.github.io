import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * Intrinsic pixel size of a picture in public/, read at build time, so a page
 * can reserve the right space for a photograph it is going to show whole and
 * the layout does not jump as it loads.
 *
 * Finding public/ is the fiddly part. Resolving `../../../public` against
 * `import.meta.url` worked from the article page but silently missed from the
 * blog index: Astro does not give every page module the same depth at build
 * time, and the index landed a directory too high, at the repository root
 * rather than inside duke-marine/. Every lookup threw "Input file is missing",
 * the catch swallowed it, and all six cards shipped with no width or height.
 *
 * So resolve against the project root instead, confirmed by looking for the
 * public/ directory rather than assuming a depth. Candidates are tried in
 * order and the first that actually exists wins, which keeps this working
 * whichever directory the build is started from.
 */
const roots = (() => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const out: string[] = [process.cwd()];
  let dir = here;
  for (let i = 0; i < 6; i++) {
    out.push(dir);
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return out.filter((d) => existsSync(path.join(d, 'public')));
})();

function locate(publicPath: string) {
  const rel = publicPath.replace(/^\//, '');
  for (const root of roots) {
    const file = path.join(root, 'public', rel);
    if (existsSync(file)) return file;
  }
  return null;
}

export async function intrinsicSize(publicPath: string) {
  const file = locate(publicPath);
  if (!file) {
    // Loud rather than silent. A missing picture should be fixed, not shipped
    // as a layout that jumps, which is exactly how the earlier bug hid.
    console.warn(`[image-size] not found in public/: ${publicPath}`);
    return null;
  }
  try {
    const { width, height } = await sharp(file).metadata();
    return width && height ? { width, height } : null;
  } catch (err) {
    console.warn(`[image-size] unreadable: ${publicPath}`, (err as Error).message);
    return null;
  }
}
