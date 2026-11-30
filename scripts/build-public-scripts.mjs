import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const entries = [
  { src: "src/scripts/embed.ts", out: "public/embed.js" },
  { src: "src/scripts/consent-banner.ts", out: "public/consent.js" },
];

async function buildWithEsbuild() {
  const esbuild = await import("esbuild");
  for (const entry of entries) {
    await esbuild.build({
      entryPoints: [entry.src],
      outfile: entry.out,
      bundle: true,
      minify: true,
      target: ["es2019"],
      format: "iife",
    });
  }
}

function buildWithTypeScriptFallback() {
  fs.mkdirSync("public", { recursive: true });
  for (const entry of entries) {
    const source = fs.readFileSync(entry.src, "utf8");
    const result = ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2019,
        module: ts.ModuleKind.None,
        removeComments: true,
      },
    });
    fs.writeFileSync(entry.out, result.outputText, "utf8");
  }
}

async function main() {
  fs.mkdirSync(path.resolve("public"), { recursive: true });
  try {
    await buildWithEsbuild();
    console.log("Built public/embed.js and public/consent.js with esbuild.");
  } catch (err) {
    console.warn(
      "esbuild binary unavailable, using TypeScript compiler fallback:",
      err instanceof Error ? err.message : String(err)
    );
    buildWithTypeScriptFallback();
    console.log("Built public/embed.js and public/consent.js via TypeScript fallback.");
  }

  for (const entry of entries) {
    const stats = fs.statSync(entry.out);
    console.log(`  ${entry.out}: ${(stats.size / 1024).toFixed(2)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
