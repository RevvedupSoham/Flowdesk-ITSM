import { build } from "esbuild";
await build({
  entryPoints: ["app/main.tsx"],
  bundle: true,
  minify: true,
  jsx: "automatic",
  outfile: "public/app.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
