/**
 * Generates web-optimised versions of every design image.
 *
 * Source:  public/designs/<file>.(jpg|jpeg|png|webp)   ← put the original images here
 * Output:  public/designs/optimized/<name>-<width>.webp
 *
 * Runs automatically before `npm run dev` and `npm run build`.
 * Already-generated files are skipped, so it is fast after the first run.
 */
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

export const WIDTHS = [480, 960, 1600];

const root = new URL("..", import.meta.url).pathname;
const srcDir = join(root, "public", "designs");
const outDir = join(srcDir, "optimized");

mkdirSync(outDir, { recursive: true });

const files = readdirSync(srcDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));

let made = 0;
for (const file of files) {
  const input = join(srcDir, file);
  const { name } = parse(file);
  const srcTime = statSync(input).mtimeMs;

  for (const width of WIDTHS) {
    const output = join(outDir, `${name}-${width}.webp`);
    if (existsSync(output) && statSync(output).mtimeMs >= srcTime) continue;
    await sharp(input)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width >= 960 ? 72 : 78 })
      .toFile(output);
    made++;
  }
}

console.log(
  `[optimize-images] ${files.length} design image(s) checked, ${made} optimised file(s) written.`,
);
