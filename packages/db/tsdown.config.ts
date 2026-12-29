import { defineConfig } from "tsdown";

export default defineConfig({
  // bin/* are CLI entries (top-level await), kept out of the package index.
  entry: [
    "src/index.ts",
    "src/schema/index.ts",
    "src/bin/migrate.ts",
    "src/bin/seed.ts",
  ],
  format: ["esm"],
  // TypeScript 7 has no classic compiler API; declarations come from its native compiler.
  dts: { generator: "tsgo" },
  // Keep .js / .d.ts output names (tsdown defaults to .mjs / .d.mts).
  fixedExtension: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
});
