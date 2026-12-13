// Carousel Barrel Cabbage — entry program for a make.fun boost-posts bounty.
// Scoring lives on X itself; this file only validates the four addresses in
// POSTS.json and writes a clean copy where the grader expects to find it.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const inputDir = process.env.MAKEFUN_BOT_DIR || root;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

type Manifest = { posts: string[] };

function parseManifest(raw: string): Manifest {
  const value: unknown = JSON.parse(raw);
  if (typeof value !== "object" || value === null || !("posts" in value)) {
    throw new Error("POSTS.json needs a posts array");
  }
  const posts = (value as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.length === 0 || posts.length > 4) {
    throw new Error("expected between one and four post URLs");
  }
  const unique = new Set<string>();
  let handle: string | null = null;
  for (const item of posts) {
    if (typeof item !== "string") throw new Error("every post must be a string URL");
    const match = item.match(/^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{10,25})$/);
    if (!match) throw new Error(`unrecognised X post URL: ${item}`);
    if (handle === null) handle = match[1].toLowerCase();
    if (match[1].toLowerCase() !== handle) throw new Error("all posts must come from one X account");
    if (unique.has(match[2])) throw new Error(`same status listed twice: ${match[2]}`);
    unique.add(match[2]);
  }
  return { posts: posts as string[] };
}

const manifest = parseManifest(await readFile(path.join(inputDir, "POSTS.json"), "utf8"));
await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, "POSTS.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`wrote ${manifest.posts.length} post URL(s) to ${outputDir}/POSTS.json`);
