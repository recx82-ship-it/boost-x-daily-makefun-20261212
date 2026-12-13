// Boost make.fun's newest posts on X — daily entry program (13 Dec edition).
// Reads POSTS.json (the quote-post URLs from @rexibeh8), validates each
// address, and copies the file into the output directory so the house scorer
// can read each post's reposts, quotes and likes. Node 22, standard library
// only — no dependencies to install, nothing fetched at run time.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const source = join(botDir, "POSTS.json");
if (!existsSync(source)) {
  throw new Error(`POSTS.json not found in ${botDir}`);
}

const parsed = JSON.parse(readFileSync(source, "utf8"));
if (!Array.isArray(parsed.posts) || parsed.posts.length === 0) {
  throw new Error("POSTS.json must hold a non-empty posts array");
}
const seen = new Set();
const statusIds = [];
for (const url of parsed.posts) {
  if (typeof url !== "string" || !/^https:\/\/x\.com\/rexibeh8\/status\/\d+$/.test(url)) {
    throw new Error(`unexpected post URL: ${url}`);
  }
  if (seen.has(url)) {
    throw new Error(`duplicate post URL: ${url}`);
  }
  seen.add(url);
  statusIds.push(url.split("/").pop());
}
if (parsed.posts.length > 4) {
  throw new Error("the daily bounty takes at most four posts");
}
// Status ids grow with time, so the list should read oldest to newest;
// warn (do not fail) if a later entry carries a smaller id than an earlier
// one, which usually means a stale link slipped into the file.
for (let i = 1; i < statusIds.length; i++) {
  if (BigInt(statusIds[i]) < BigInt(statusIds[i - 1])) {
    console.warn(`posts out of order at index ${i}: ${parsed.posts[i]}`);
  }
}

mkdirSync(outputDir, { recursive: true });
const destination = join(outputDir, "POSTS.json");
copyFileSync(source, destination);

// Verify the copy landed byte-for-byte; the scorer reads this file, so a
// truncated or altered copy must fail loudly here rather than score zero.
const before = readFileSync(source);
const after = readFileSync(destination);
if (!before.equals(after)) {
  throw new Error("POSTS.json copy does not match the source bytes");
}
console.log(`POSTS.json: ${parsed.posts.length} posts copied and verified`);
for (const url of parsed.posts) {
  console.log(`  ${url}`);
}
