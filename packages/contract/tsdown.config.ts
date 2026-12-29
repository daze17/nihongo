import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/write-openapi.ts"],
  format: ["esm"],
  // TypeScript 7 has no classic compiler API; declarations come from its native compiler.
  dts: { generator: "tsgo" },
  // Keep .js / .d.ts output names (tsdown defaults to .mjs / .d.mts).
  fixedExtension: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
});
