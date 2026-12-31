// Junta los módulos de un juego en un único HTML compactado, listo para publicar.
// Uso: npm run build
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const GAMES = ["bolas-de-nieve"];

for (const game of GAMES) {
  const { outputFiles } = await build({
    entryPoints: [join(here, game, "main.js")],
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    target: "es2022",
    charset: "utf8",
    external: ["three", "three/*"],
  });
  const code = outputFiles[0].text.replaceAll("</script", "<\\/script").trim();
  const page = readFileSync(join(here, game, "pagina.html"), "utf8");
  if (page.split("<!--JUEGO-->").length !== 2) throw new Error(`${game}/pagina.html debe tener un solo <!--JUEGO-->`);
  const html = page.replace("<!--JUEGO-->", () => `<script type="module">\n${code}\n</script>`);
  writeFileSync(join(here, "..", `${game}.html`), html);
  console.log(`${game}.html  ${(html.length / 1024).toFixed(0)} KB`);
}
