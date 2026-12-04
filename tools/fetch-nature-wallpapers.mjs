#!/usr/bin/env node
// Downloads the free-licence nature wallpapers that the launcher lists under
// Settings → Backgrounds → Nature photos, with their credits.
//
// Photos come from the Featured pictures of Wikimedia Commons. Only public-domain,
// CC0, CC BY and CC BY-SA files are accepted, and each file's author, licence and
// source page are written to launcher/assets/nature/CREDITS.md and MANIFEST.json.
//
//   node tools/fetch-nature-wallpapers.mjs              download every missing photo
//   node tools/fetch-nature-wallpapers.mjs --force      replace the photos already there
//   node tools/fetch-nature-wallpapers.mjs --list       show the candidates, download nothing
//   node tools/fetch-nature-wallpapers.mjs --pick peaks="File:Example.jpg"
//                                                       use that Commons file for one photo
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = join(ROOT, "launcher", "assets", "nature");
const API = "https://commons.wikimedia.org/w/api.php";
const USER_AGENT = "AeroTizen-nature-wallpapers/1.0 (https://github.com/helalaou/AeroTizen)";
// Wikimedia serves these widths without rendering a new thumbnail.
const WALLPAPER_WIDTH_PX = 1920;
const THUMBNAIL_WIDTH_PX = 500;
const MIN_SOURCE_WIDTH_PX = 2400;
const MIN_ASPECT = 1.3;
const MAX_ASPECT = 2.2;
const SEARCH_LIMIT = 40;
const REQUEST_DELAY_MS = 400;

// The ids match NATURE_PHOTOS in launcher/src/backgrounds/scenes.ts.
const PHOTOS = [
  { photo: "peaks", search: "mountain peaks" },
  { photo: "lake", search: "mountain lake reflection" },
  { photo: "coast", search: "coast cliffs sea" },
  { photo: "forest", search: "forest" },
  { photo: "desert", search: "desert dunes" },
  { photo: "aurora", search: "aurora borealis" },
  { photo: "canyon", search: "canyon" },
  { photo: "glacier", search: "glacier" },
];

// Public domain and CC0 first, then attribution licences. Anything else is skipped.
const LICENCE_RANKS = [
  [/^(cc0|pd)/i, 0],
  [/^cc-by-\d/i, 1],
  [/^cc-by-sa-\d/i, 2],
];

const licenceRank = (licence) => LICENCE_RANKS.find(([pattern]) => pattern.test(licence || ""))?.[1];
const plainText = (html) =>
  (html || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseArguments = (argv) => {
  const picks = new Map();
  for (const argument of argv) {
    const match = /^--pick=?(.*)$/.exec(argument);
    if (match && match[1]) {
      const [photo, ...title] = match[1].split("=");
      picks.set(photo, title.join("="));
    }
  }
  argv.forEach((argument, index) => {
    if (argument === "--pick" && argv[index + 1]) {
      const [photo, ...title] = argv[index + 1].split("=");
      picks.set(photo, title.join("="));
    }
  });
  return { force: argv.includes("--force"), list: argv.includes("--list"), picks };
};

const request = async (params) => {
  const url = API + "?" + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params });
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`Wikimedia Commons answered ${response.status} for ${url}`);
  }
  return response.json();
};

const IMAGE_INFO = {
  prop: "imageinfo",
  iiprop: "url|size|mime|extmetadata",
  iiurlwidth: String(WALLPAPER_WIDTH_PX),
  iiextmetadatafilter: "License|LicenseShortName|LicenseUrl|Artist|Credit",
};

const describe = (page) => {
  const info = page.imageinfo?.[0];
  if (!info) {
    return null;
  }
  const meta = info.extmetadata || {};
  const licence = meta.License?.value || "";
  return {
    title: page.title,
    width: info.width,
    height: info.height,
    mime: info.mime,
    wallpaperUrl: info.thumburl || info.url,
    pageUrl: info.descriptionurl,
    licence,
    licenceName: plainText(meta.LicenseShortName?.value) || licence,
    licenceUrl: meta.LicenseUrl?.value || "",
    author: plainText(meta.Artist?.value) || plainText(meta.Credit?.value) || "Unknown",
    rank: licenceRank(licence),
  };
};

const suitable = (candidate) =>
  candidate &&
  candidate.rank !== undefined &&
  candidate.mime === "image/jpeg" &&
  candidate.width >= MIN_SOURCE_WIDTH_PX &&
  candidate.width / candidate.height >= MIN_ASPECT &&
  candidate.width / candidate.height <= MAX_ASPECT;

const findCandidates = async ({ search }) => {
  const result = await request({
    action: "query",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: String(SEARCH_LIMIT),
    gsrsearch: `${search} incategory:"Featured_pictures_on_Wikimedia_Commons" filemime:image/jpeg`,
    ...IMAGE_INFO,
  });
  const pages = [...(result.query?.pages || [])].sort((left, right) => (left.index || 0) - (right.index || 0));
  // Keep search relevance inside each licence group.
  return pages
    .map(describe)
    .filter(suitable)
    .sort((left, right) => left.rank - right.rank);
};

const findPick = async (title) => {
  const result = await request({ action: "query", titles: title, ...IMAGE_INFO });
  const candidate = describe(result.query?.pages?.[0] || {});
  if (!candidate || candidate.rank === undefined) {
    throw new Error(`${title} is missing or its licence is not public domain, CC0, CC BY or CC BY-SA.`);
  }
  return candidate;
};

const thumbnailUrl = (url) => url.replace(/\/\d+px-([^/]+)$/, `/${THUMBNAIL_WIDTH_PX}px-$1`);

const download = async (url, path) => {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`Download failed with ${response.status}: ${url}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
  return { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
};

const writeCredits = async (manifest) => {
  const rows = manifest.assets
    .map(
      (asset) =>
        `| \`${asset.file}\` | [${asset.title.replace(/^File:/, "")}](${asset.source}) | ${asset.author.replace(/\|/g, "/")} | ${
          asset.licenceUrl ? `[${asset.licence}](${asset.licenceUrl})` : asset.licence
        } |`,
    )
    .join("\n");
  const credits = `# Nature wallpaper credits

These photos come from the Featured pictures of [Wikimedia Commons](https://commons.wikimedia.org/).
\`tools/fetch-nature-wallpapers.mjs\` downloaded them as ${WALLPAPER_WIDTH_PX} px wide JPEG renditions,
with ${THUMBNAIL_WIDTH_PX} px thumbnails in \`thumbs/\` for the Settings swatches. They are not part of
the MIT-licensed source code: each photo keeps the licence listed below. Keep this notice
with the photos, and credit the authors when you share them. CC BY-SA photos stay under
CC BY-SA when changed.

| File | Source | Author | Licence |
| --- | --- | --- | --- |
${rows}
`;
  await writeFile(join(OUTPUT, "CREDITS.md"), credits);
  await writeFile(join(OUTPUT, "MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
};

const main = async () => {
  const { force, list, picks } = parseArguments(process.argv.slice(2));
  const manifestPath = join(OUTPUT, "MANIFEST.json");
  const previous = existsSync(manifestPath) ? JSON.parse(await readFile(manifestPath, "utf8")) : { assets: [] };
  const assets = new Map(previous.assets.map((asset) => [asset.photo, asset]));
  const used = new Set(previous.assets.map((asset) => asset.title));
  for (const entry of PHOTOS) {
    const file = entry.photo + ".jpg";
    const target = join(OUTPUT, file);
    const picked = picks.get(entry.photo);
    if (!force && !list && !picked && existsSync(target) && assets.has(entry.photo)) {
      console.log(`${entry.photo}: already present`);
      continue;
    }
    await wait(REQUEST_DELAY_MS);
    if (list) {
      const candidates = await findCandidates(entry);
      console.log(`\n${entry.photo} (${entry.search}):`);
      candidates.slice(0, 8).forEach((candidate) => {
        console.log(`  ${candidate.title}  ${candidate.width}x${candidate.height}  ${candidate.licenceName}`);
      });
      continue;
    }
    const candidate = picked
      ? await findPick(picked)
      : (await findCandidates(entry)).find((candidate) => !used.has(candidate.title));
    if (!candidate) {
      console.warn(`${entry.photo}: no suitable photo found; try --list and --pick.`);
      continue;
    }
    used.delete(assets.get(entry.photo)?.title);
    used.add(candidate.title);
    await wait(REQUEST_DELAY_MS);
    const image = await download(candidate.wallpaperUrl, target);
    await wait(REQUEST_DELAY_MS);
    await download(thumbnailUrl(candidate.wallpaperUrl), join(OUTPUT, "thumbs", file));
    assets.set(entry.photo, {
      photo: entry.photo,
      file,
      title: candidate.title,
      source: candidate.pageUrl,
      author: candidate.author,
      licence: candidate.licenceName,
      licenceUrl: candidate.licenceUrl,
      bytes: image.bytes,
      sha256: image.sha256,
    });
    console.log(`${entry.photo}: ${candidate.title} (${candidate.licenceName}, ${candidate.author})`);
  }
  if (!list) {
    const ordered = PHOTOS.map(({ photo }) => assets.get(photo)).filter(Boolean);
    await writeCredits({ source: "Wikimedia Commons featured pictures", assets: ordered });
    console.log(`\nSaved ${ordered.length} photos and their credits in ${OUTPUT}`);
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
