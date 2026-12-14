#!/usr/bin/env node
/**
 * Image optimizer for the portfolio.
 *
 * Finds every image that the site actually references, writes a WebP copy
 * next to it (same folder and name, .webp), and can rewrite the references
 * and delete the replaced originals.
 *
 * Usage (from the project root):
 *   npm i -D sharp                        # once
 *   node scripts/optimize-images.cjs      # write .webp files only
 *   node scripts/optimize-images.cjs --rewrite   # + point HTML/JSON/JS at .webp
 *   node scripts/optimize-images.cjs --cleanup   # + delete replaced originals
 *
 * Animated GIFs become animated WebP files; the GIF stays as a fallback
 * inside <picture>.
 */
const fs = require("fs");
const path = require("path");

let sharp;
try {
  sharp = require("sharp");
} catch (e) {
  console.error("sharp is not installed. Run: npm i -D sharp");
  process.exit(1);
}

const ROOT = path.resolve(__dirname, "..");
const IMG_DIR = path.join(ROOT, "assets", "img");
const args = new Set(process.argv.slice(2));
const DO_REWRITE = args.has("--rewrite");
const DO_CLEANUP = args.has("--cleanup");

/** Folders that may reference images. */
const SOURCE_DIRS = [
  { dir: ROOT, ext: [".html"] },
  { dir: path.join(ROOT, "assets", "js"), ext: [".js"] },
  { dir: path.join(ROOT, "assets", "data"), ext: [".json"] },
  { dir: path.join(ROOT, "scripts"), ext: [".cjs"] },
];

/** Max rendered width per folder, and WebP quality. `skip` keeps the original
 * file (logos are favicons and og:image, so they stay PNG). */
const RULES = [
  { match: /^logo\//, skip: true },
  // The two animated files were hand-tuned: half the frames, doubled frame delay.
  // Re-running this script would rebuild them with every source frame.
  { match: /^hero_scetion\/hero-img\.webp$/, skip: true },
  { match: /^hero_scetion\/hi\.webp$/, skip: true },
  { match: /^portfolio\//, maxWidth: 1100, quality: 78 },
  { match: /^certificates\//, maxWidth: 900, quality: 80 },
  { match: /^aboutMe_scection\//, maxWidth: 800, quality: 80 },
  { match: /^techniques_section\//, maxWidth: 400, quality: 82 },
  { match: /^services_section\//, maxWidth: 400, quality: 82 },
  { match: /^hero_scetion\/hero-img\b/, maxWidth: 480, quality: 50, effort: 6 },
  { match: /^hero_scetion\/hi\b/, maxWidth: 96, quality: 45 },
  { match: /^hero_scetion\//, maxWidth: 640, quality: 72 },
];

// Spaces are allowed in the path: one screenshot is named "3_ Main_Search_Page.png".
const IMG_REF = /assets\/img\/[^"'()<>]+?\.(?:png|jpe?g|gif)/gi;

function collectSources() {
  const files = [];
  for (const group of SOURCE_DIRS) {
    if (!fs.existsSync(group.dir)) continue;
    for (const name of fs.readdirSync(group.dir)) {
      const full = path.join(group.dir, name);
      if (!fs.statSync(full).isFile()) continue;
      if (group.ext.includes(path.extname(name).toLowerCase())) files.push(full);
    }
  }
  return files;
}

function referencedImages(files) {
  const refs = new Map(); // "portfolio/x/1.png" -> Set(source files)
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    let m;
    IMG_REF.lastIndex = 0;
    while ((m = IMG_REF.exec(text))) {
      const rel = m[0].slice("assets/img/".length);
      if (!refs.has(rel)) refs.set(rel, new Set());
      refs.get(rel).add(file);
    }
  }
  return refs;
}

function ruleFor(rel) {
  return RULES.find((r) => r.match.test(rel)) || { maxWidth: 1000, quality: 80 };
}

function webpName(p) {
  return p.replace(/\.(png|jpe?g|gif)$/i, ".webp");
}

function rewrite(file, rel) {
  const base = rel.replace(/\.(png|jpe?g|gif)$/i, "");
  const text = fs.readFileSync(file, "utf8");
  let next = text;
  for (const ext of [".png", ".jpg", ".jpeg", ".gif", ".PNG", ".JPG"]) {
    next = next.split(`assets/img/${base}${ext}`).join(`assets/img/${base}.webp`);
  }
  if (next !== text) fs.writeFileSync(file, next);
}

async function main() {
  const refs = referencedImages(collectSources());
  const rows = [];
  let before = 0;
  let after = 0;

  for (const [rel, inFiles] of [...refs].sort()) {
    const src = path.join(IMG_DIR, rel);
    if (!fs.existsSync(src)) {
      console.log("MISSING  " + rel);
      continue;
    }
    const isGif = /\.gif$/i.test(src);
    const meta = await sharp(src, { animated: isGif }).metadata();
    const animated = isGif && (meta.pages || 1) > 1;
    const rule = ruleFor(rel);
    if (rule.skip) continue;
    const out = webpName(src);

    let pipeline = sharp(src, { animated });
    if (meta.width && meta.width > rule.maxWidth) {
      pipeline = pipeline.resize({ width: rule.maxWidth, withoutEnlargement: true });
    }
    await pipeline
      .webp({
        quality: rule.quality,
        effort: rule.effort || 5,
        smartSubsample: true,
        ...(animated ? { loop: 0 } : {}),
      })
      .toFile(path.join(IMG_DIR, ".__tmp.webp"));
    fs.renameSync(path.join(IMG_DIR, ".__tmp.webp"), out);

    const sizeBefore = fs.statSync(src).size;
    const sizeAfter = fs.statSync(out).size;
    before += sizeBefore;
    after += sizeAfter;
    rows.push({
      file: rel,
      wasKb: Math.round(sizeBefore / 1024),
      nowKb: Math.round(sizeAfter / 1024),
      saved: Math.round((1 - sizeAfter / sizeBefore) * 100) + "%",
      frames: animated ? meta.pages : 1,
    });
    if (DO_REWRITE) for (const f of inFiles) rewrite(f, rel);
  }

  rows.sort((a, b) => b.wasKb - a.wasKb);
  console.table(rows.slice(0, 30));
  console.log(
    `\n${rows.length} images: ${(before / 1048576).toFixed(1)} MB -> ${(
      after / 1048576
    ).toFixed(1)} MB, ${Math.round((1 - after / before) * 100)}% smaller`
  );

  if (DO_CLEANUP) {
    // Delete every PNG/JPG that now has a .webp sibling (logos stay PNG).
    let removed = 0;
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== "logo") walk(full);
          continue;
        }
        if (!/\.(png|jpe?g)$/i.test(entry.name)) continue; // animated GIFs keep as fallback
        if (!fs.existsSync(webpName(full))) continue;
        fs.unlinkSync(full);
        removed++;
      }
    };
    walk(IMG_DIR);
    console.log(`Deleted ${removed} replaced originals.`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
