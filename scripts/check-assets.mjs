import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = process.cwd();
const FORBIDDEN_HOTLINKS = [
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "kit.fontawesome.com",
  "ka-f.fontawesome.com",
  "use.fontawesome.com",
  "api.fontshare.com",
  "cdn.jsdelivr.net",
  "unpkg.com",
];

const FONT_EXTENSIONS = new Set([".woff", ".woff2", ".ttf", ".otf", ".eot"]);
const errors = [];

function walkFiles(dir, fileList = []) {
  if (!existsSync(dir)) return fileList;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      walkFiles(fullPath, fileList);
    } else {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

// 1. Check pinned versions in package.json
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
for (const section of ["dependencies", "devDependencies"]) {
  const deps = pkg[section] ?? {};
  for (const [name, version] of Object.entries(deps)) {
    if (/^[\^~><*]/.test(String(version))) {
      errors.push(
        `Unpinned dependency in ${section}: "${name}": "${version}". Pin exact versions.`,
      );
    }
  }
}

if (!existsSync(join(ROOT, "package-lock.json"))) {
  errors.push("Missing package-lock.json. Dependencies must be locked.");
}

// 2. Ensure no git-tracked font binaries exist in public/fonts/licensed
try {
  const trackedLicensed = execSync("git ls-files public/fonts/licensed", {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.endsWith(".gitkeep"));

  if (trackedLicensed.length > 0) {
    errors.push(
      `Licensed font directory contains git-tracked files (${trackedLicensed.join(", ")}). Never commit commercial font binaries.`,
    );
  }
} catch {
  // Ignore if git is unavailable in isolated container
}

// 3. Ensure any fallback fonts include an accompanying LICENSE / OFL notice
const fallbackDir = join(ROOT, "public", "fonts", "fallback");
const fallbackFonts = walkFiles(fallbackDir).filter((file) =>
  FONT_EXTENSIONS.has(extname(file).toLowerCase()),
);
if (fallbackFonts.length > 0) {
  const hasLicense =
    existsSync(join(fallbackDir, "OFL.txt")) || existsSync(join(fallbackDir, "LICENSE.txt"));
  if (!hasLicense) {
    errors.push(
      "Fallback font files found in public/fonts/fallback without OFL.txt or LICENSE.txt.",
    );
  }
}

// 4. Scan src/ for forbidden third-party font/icon CDN hotlinks
const srcFiles = walkFiles(join(ROOT, "src")).filter((file) =>
  /\.(ts|tsx|js|jsx|css|mjs)$/.test(file),
);
for (const file of srcFiles) {
  const content = readFileSync(file, "utf8");
  for (const domain of FORBIDDEN_HOTLINKS) {
    if (content.includes(domain)) {
      errors.push(`Forbidden external hotlink "${domain}" detected in ${file}.`);
    }
  }
}

if (errors.length > 0) {
  console.error("Asset & License Policy Check FAILED:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log("Asset & License Policy Check PASSED.");
