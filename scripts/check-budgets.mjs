import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = process.cwd();
const NEXT_STATIC_CHUNKS = join(ROOT, ".next", "static", "chunks");

// Hard performance budgets (bytes)
const BUDGETS = {
  maxSingleJsChunkGzipBytes: 180 * 1024, // 180 KiB gzipped per standard chunk
  maxThreeJsChunkGzipBytes: 260 * 1024, // 260 KiB gzipped hard cap for lazy R3F + Three.js chunk
  maxTotalModelsBytes: 1536 * 1024, // 1.5 MiB total compressed GLB/Draco/meshopt models
  maxTotalTexturesBytes: 1536 * 1024, // 1.5 MiB total KTX2/WebP 3D textures
};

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

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(2)} KiB`;
}

if (!existsSync(NEXT_STATIC_CHUNKS)) {
  console.error(
    "Missing .next/static/chunks directory. Run `npm run build` before `npm run check:budgets`.",
  );
  process.exit(1);
}

const errors = [];
const jsChunks = walkFiles(NEXT_STATIC_CHUNKS).filter((file) => extname(file) === ".js");

let totalJsGzip = 0;
for (const chunkPath of jsChunks) {
  const raw = readFileSync(chunkPath);
  const gzipBytes = gzipSync(raw).byteLength;
  totalJsGzip += gzipBytes;

  const isThreeChunk = raw.includes("THREE.WebGLRenderer") || raw.includes("__THREE_DEVTOOLS__");
  const limit = isThreeChunk ? BUDGETS.maxThreeJsChunkGzipBytes : BUDGETS.maxSingleJsChunkGzipBytes;

  if (gzipBytes > limit) {
    errors.push(
      `Chunk ${chunkPath.replace(ROOT, "")} is ${formatKiB(gzipBytes)} gzipped (limit: ${formatKiB(limit)}).`,
    );
  }
}

const modelFiles = walkFiles(join(ROOT, "public", "models")).filter((f) => !f.endsWith(".gitkeep"));
const totalModelBytes = modelFiles.reduce((sum, file) => sum + statSync(file).size, 0);
if (totalModelBytes > BUDGETS.maxTotalModelsBytes) {
  errors.push(
    `Total 3D models size is ${formatKiB(totalModelBytes)} (limit: ${formatKiB(BUDGETS.maxTotalModelsBytes)}).`,
  );
}

const textureFiles = walkFiles(join(ROOT, "public", "textures")).filter(
  (f) => !f.endsWith(".gitkeep"),
);
const totalTextureBytes = textureFiles.reduce((sum, file) => sum + statSync(file).size, 0);
if (totalTextureBytes > BUDGETS.maxTotalTexturesBytes) {
  errors.push(
    `Total 3D textures size is ${formatKiB(totalTextureBytes)} (limit: ${formatKiB(BUDGETS.maxTotalTexturesBytes)}).`,
  );
}

console.log(
  `Bundle Budget Summary: ${jsChunks.length} client JS chunks (${formatKiB(totalJsGzip)} total gzipped across all routes), models: ${formatKiB(totalModelBytes)}, textures: ${formatKiB(totalTextureBytes)}.`,
);

if (errors.length > 0) {
  console.error("Performance Budget Check FAILED:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log("Performance Budget Check PASSED.");
