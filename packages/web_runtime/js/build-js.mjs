// Adapted from anomalyco/blood-web (MIT, commit 7455e0e).
// Reproducible zero-dependency JS minifier/bundler for packages/web_runtime/js (uses Bun.build).
// Usage: bun packages/web_runtime/js/build-js.mjs [--all]
//
// Produces:
//   blood-tap.min.js     Tier 1 declarative runtime (0 WASM)
//   blood-motion.min.js  Lazy motion chunk
//   blood-net.min.js     Lazy net/SSE/timer/route/shortcut chunk
//   blood-core.min.js    Core BWOP v4 runtime (lazy-imports *.min.js chunks)
//   blood-boot.min.js    Single-request boot + core bundle (lazy-imports *.min.js chunks)
// With --all, also rebuilds blood-{worker,canvas2d,gpu,audio,worklet}.min.js.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const jsDir = import.meta.dir;
const all = process.argv.includes("--all");
const lazyPlugin = {
  name: "bw-lazy-chunks",
  setup(build) {
    build.onResolve({ filter: /^\.\/blood-(motion|net)\.js$/ }, (args) => ({
      path: args.path.replace(/\.js$/, ".min.js"),
      external: true,
    }));
  },
};

async function buildOne(entryName, outName, keepLazy = false) {
  const entry = join(jsDir, entryName);
  const outfile = join(jsDir, outName);
  const res = await Bun.build({
    entrypoints: [entry],
    target: "browser",
    format: "esm",
    minify: true,
    plugins: keepLazy ? [lazyPlugin] : [],
  });
  if (!res.success) {
    for (const log of res.logs) console.error(log);
    throw new Error(`build-js failed for ${entryName}`);
  }
  let code = await res.outputs[0].text();
  if (keepLazy) {
    // Bun 1.2 preserves the original specifier string on external dynamic imports; normalize to .min.js.
    code = code
      .replaceAll('"./blood-motion.js"', '"./blood-motion.min.js"')
      .replaceAll("'./blood-motion.js'", "'./blood-motion.min.js'")
      .replaceAll('"./blood-net.js"', '"./blood-net.min.js"')
      .replaceAll("'./blood-net.js'", "'./blood-net.min.js'");
    if (!code.includes("./blood-motion.min.js") || !code.includes("./blood-net.min.js")) {
      throw new Error(`${outName}: expected external lazy imports for blood-motion.min.js and blood-net.min.js`);
    }
  }
  if (!code.endsWith("\n")) code += "\n";
  writeFileSync(outfile, code, "utf8");
  const buf = Buffer.from(code, "utf8");
  const gz = gzipSync(buf, { level: 9 }).byteLength;
  const br = brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).byteLength;
  console.log(`${outName.padEnd(26)} raw=${String(buf.byteLength).padStart(6)}  gz9=${String(gz).padStart(5)}  br11=${String(br).padStart(5)}`);
}

await buildOne("blood-tap.js", "blood-tap.min.js");
await buildOne("blood-motion.js", "blood-motion.min.js");
await buildOne("blood-net.js", "blood-net.min.js");
await buildOne("blood-core.js", "blood-core.min.js", true);
await buildOne("blood-boot.js", "blood-boot.min.js", true);

if (all) {
  for (const name of ["worker", "canvas2d", "gpu", "audio", "worklet"]) {
    await buildOne(`blood-${name}.js`, `blood-${name}.min.js`);
  }
}
