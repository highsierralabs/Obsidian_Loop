// Makes site/obsidian-loop.flac and site/levels.js from the finished loop, and copies the OpenProd
// project that lies beside it.
// Usage: node tools/make.mjs <path to the 24-bit obsidian-loop.flac>   Needs ffmpeg on PATH.
// 16 bits with dither: about half the download, and the same number of samples, so it still loops.
import { execFileSync } from "node:child_process";
import { copyFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = process.argv[2] ?? fileURLToPath(new URL("../../OpenProd_test/release/obsidian-loop.flac", import.meta.url));
const site = (f) => fileURLToPath(new URL(`../site/${f}`, import.meta.url)), out = site("obsidian-loop.flac");
copyFileSync(src.replace(/\.flac$/, ".openprod"), site("obsidian-loop.openprod"));
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-map_metadata", "-1", "-af", "aresample=out_sample_fmt=s16:dither_method=triangular", "-compression_level", "12",
  "-metadata", "title=Obsidian 93.3 (loop)", "-metadata", "album=Synthwave City", out]);
const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", out, "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
const frames = pcm.length / 4, N = 512, rms = Array.from({ length: N }, (_, k) => {
  let sum = 0; const a = Math.floor((k * frames) / N), z = Math.floor(((k + 1) * frames) / N);
  for (let i = a; i < z; i++) sum += pcm.readInt16LE(i * 4) ** 2 + pcm.readInt16LE(i * 4 + 2) ** 2;
  return Math.sqrt(sum / (2 * (z - a)));
}), top = Math.max(...rms);
writeFileSync(site("levels.js"), `// Made by tools/make.mjs.\nexport const FRAMES = ${frames}, BYTES = ${statSync(out).size};\nexport const LEVELS = [${rms.map((x) => (x / top).toFixed(2))}];\n`);
console.log(`make: ${frames} frames, ${(statSync(out).size / 1e6).toFixed(1)} MB`);
