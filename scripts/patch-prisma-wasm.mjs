import fs from "node:fs";
import path from "node:path";

/**
 * Next.js 16 Turbopack membutuhkan suffix `?module` agar import `.wasm` di-compile
 * sebagai WebAssembly.Module (seperti pada wasm-edge-light-loader.mjs), bukan
 * ESM-instantiated namespace. Script ini berjalan otomatis setelah `prisma generate`
 * sehingga Prisma D1 WASM berjalan mulus di Cloudflare Workers.
 */
const loaderPath = path.join(
  process.cwd(),
  "src",
  "generated",
  "prisma",
  "wasm-worker-loader.mjs"
);

if (fs.existsSync(loaderPath)) {
  const original = fs.readFileSync(loaderPath, "utf8");
  const patched = original.replace(
    "import('./query_engine_bg.wasm')",
    "import('./query_engine_bg.wasm?module')"
  );
  if (patched !== original) {
    fs.writeFileSync(loaderPath, patched, "utf8");
    console.log("✔ Patched src/generated/prisma/wasm-worker-loader.mjs with ?module");
  }
}
