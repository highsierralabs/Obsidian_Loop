// Draws site/card.png, the picture a chat or social app shows for a link to the page.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const at = (p) => fileURLToPath(new URL(p, import.meta.url)), pw = createRequire((process.env.PLAYWRIGHT_DIR ?? at("../../Polyhedra_viewer")) + "/package.json")("playwright");
const s = createServer((q, r) => { const f = ["/levels.js", "/scene.js"].includes(q.url) ? q.url.slice(1) : "index.html"; r.writeHead(200, { "Content-Type": f.endsWith("js") ? "text/javascript" : "text/html" }); r.end(readFileSync(at(`../site/${f}`))); });
await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(`http://127.0.0.1:${s.address().port}/`);
await p.addStyleTag({ content: "#panel{display:none!important}body{flex-direction:row!important;gap:70px!important}header{text-align:left!important;width:460px;margin-bottom:210px}h1{font-size:76px!important}header p{font-size:28px;line-height:1.35}#ring{width:540px!important}" });
await p.waitForTimeout(400); await p.screenshot({ path: at("../site/card.png") }); await b.close(); s.close();
