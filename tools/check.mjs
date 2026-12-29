// Opens the site as visitors will, under /Obsidian_Loop/, in three browser engines at phone and
// desktop size, and plays across the join. Usage: node tools/check.mjs [--shots <dir>]
// Playwright and its browsers come from PLAYWRIGHT_DIR, by default the Polyhedra_viewer folder.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)), at = process.argv.indexOf("--shots"), shots = at > 0 ? resolve(process.argv[at + 1]) : null;
const pw = createRequire(join(process.env.PLAYWRIGHT_DIR ?? join(root, "../Polyhedra_viewer"), "package.json"))("playwright");
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript", flac: "audio/flac", png: "image/png" };
const server = createServer((q, r) => { const p = new URL(q.url, "http://x").pathname, f = p.startsWith("/Obsidian_Loop/") && !p.includes("..") ? join(root, "site", p.slice(15) || "index.html") : ""; if (!f || !existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "Content-Type": MIME[f.split(".").pop()] ?? "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Obsidian_Loop/`;
if (shots) mkdirSync(shots, { recursive: true });

async function run(engine) {
  let step = "launch", late; const bad = [], b = await pw[engine].launch(engine === "chromium" ? { args: ["--autoplay-policy=user-gesture-required"] } : {});
  const want = (ok, what) => { if (!ok) bad.push(what); };
  const slow = new Promise((_, no) => { late = setTimeout(() => no(new Error(`still at "${step}" after 45 s`)), 45000); });
  try { await Promise.race([slow, (async () => {
    const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, ...(engine === "firefox" ? {} : { isMobile: true, hasTouch: true }) }), p = await c.newPage(), hosts = new Set();
    p.on("pageerror", (e) => bad.push(`page error: ${e.message}`)); p.on("console", (m) => m.type() === "error" && bad.push(`console: ${m.text()}`));
    p.on("request", (q) => { if (!q.url().startsWith("data:")) hosts.add(new URL(q.url()).host); });
    // Stands in for Safari's audio session, and notes what it was set to when the sound was opened.
    await p.addInitScript(() => { if (!window.AudioContext) return; const s = { type: "auto" }; Object.defineProperty(navigator, "audioSession", { value: s, configurable: true }); const A = window.AudioContext; window.AudioContext = class extends A { constructor(o) { super(o); window.sessionType = s.type; } }; });
    await p.goto(url); await p.waitForTimeout(300);
    if (shots) await p.screenshot({ path: join(shots, `${engine}-phone.png`) });
    // A new window for each size: Playwright's Firefox hangs when a narrow one is resized.
    for (const w of [320, 1280]) {
      step = `width ${w}`; const d = await b.newContext({ viewport: { width: w, height: w > 1000 ? 800 : 640 } }), q = await d.newPage(); await q.goto(url); await q.waitForTimeout(200);
      want(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sideways scroll at ${w}`);
      want(await q.evaluate(() => [...document.querySelectorAll("nav button")].every((x) => x.scrollWidth <= x.clientWidth)), `a section name is cut off at ${w}`);
      if (shots) await q.screenshot({ path: join(shots, `${engine}-${w}.png`) });
      await d.close();
    }
    step = "downloads"; const files = await p.evaluate(async () => { const out = []; for (const a of document.querySelectorAll("a[download]")) { const r = await fetch(a.href), b = await r.arrayBuffer(); out.push([a.getAttribute("href"), r.status, b.byteLength, a.href.endsWith(".openprod") ? JSON.parse(new TextDecoder().decode(b)).tracks.length : 0]); } return out; });
    want(files.length === 2 && files.every((f) => f[1] === 200 && f[2] > 1e5) && files[1][3] === 15, `downloads: ${JSON.stringify(files)}`);
    step = "play"; await p.click("#play");
    // Playwright's WebKit for Windows is built without Web Audio: only its layout and message can be checked.
    if (!(await p.evaluate(() => "AudioContext" in window))) { want((await p.textContent("#say")).includes("cannot play"), "no message without Web Audio"); console.log(`${engine}: ${bad.length ? `FAIL\n  ${bad.join("\n  ")}` : "ok for layout; NOT CHECKED: playback, this build has no Web Audio"}`); return; }
    await p.waitForFunction(() => window.loopPage.state.playing, null, { timeout: 30000 });
    want((await p.evaluate(() => window.sessionType)) === "playback", "an iPhone on silent would mute it");
    // And without one, as in every other browser.
    { const d = await b.newContext(), q = await d.newPage(); q.on("pageerror", (e) => bad.push(`page error with no audio session: ${e.message}`)); await q.goto(url); await q.click("#play"); await q.waitForFunction(() => window.loopPage.state.playing, null, { timeout: 30000 }).catch(() => bad.push("does not play with no audio session")); await d.close(); }
    step = "join";
    // Straight to the last second, then over the join.
    await p.evaluate(() => { const r = document.querySelector("#ring canvas").getBoundingClientRect(), a = -0.045; document.querySelector("#ring canvas").dispatchEvent(new MouseEvent("click", { clientX: r.left + r.width / 2 + Math.sin(a) * r.width * 0.4, clientY: r.top + r.height / 2 - Math.cos(a) * r.width * 0.4 })); });
    const s0 = await p.evaluate(() => window.loopPage.state); await p.waitForTimeout(2500); const s1 = await p.evaluate(() => window.loopPage.state), said = await p.textContent("#say");
    want(s1.frames === 6582912 + 144000, `holds ${s1.frames} samples, not the loop and three seconds`); want(s1.rate === 48000, `plays at ${s1.rate}`); want(s1.running === "running", `audio is ${s1.running}`);
    want(s0.at < 6582912 / 48000 && s1.at > 6582912 / 48000, `did not cross the join: ${s0.at} to ${s1.at}`); want(said.includes("Time round: 2"), `says "${said}"`);
    // The grid is one line on for every two beats, whatever the clock read when the music began.
    for (let k = 0; k < 5; k++) { await p.waitForTimeout(130); const s = await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => ok(window.loopPage.state)))), off = Math.abs(((s.clock / 1000 - s.line + 1.5) % 1) - 0.5); want(off < 0.06, `the grid is ${off.toFixed(3)} of a line off the beat`); }
    step = "less motion"; { const d = await b.newContext({ reducedMotion: "reduce" }), q = await d.newPage(); await q.goto(url); const a = await q.evaluate(() => window.loopPage.state.clock); await q.waitForTimeout(500); want(a === (await q.evaluate(() => window.loopPage.state.clock)), "the scene moves with reduced motion on"); await d.close(); }
    step = "section"; await p.click("nav button:nth-child(7)"); await p.waitForTimeout(400); want((await p.textContent("#say")).startsWith("Chorus 2"), "a section button does not go there");
    if (shots) await p.screenshot({ path: join(shots, `${engine}-playing.png`) });
    // What the browser really plays, sample for sample: the opening and then the loop at the start,
    // and the file's end and start at the join.
    step = "seam"; const seam = await p.evaluate(async () => { const live = window.loopPage.source, N = 6582912, get = async (f) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(await (await fetch(f)).arrayBuffer()), [F, P] = await Promise.all([get("obsidian-loop.flac"), get("opening.flac")]);
      const play = async (from, long) => { const o = new OfflineAudioContext(2, long, 48000), s = new AudioBufferSourceNode(o, { buffer: live.buffer, loop: live.loop, loopStart: live.loopStart, loopEnd: live.loopEnd }); s.connect(o.destination); s.start(0, from / 48000); return o.startRendering(); };
      const far = (y, want) => { let m = 0; for (let c = 0; c < 2; c++) { const z = y.getChannelData(c), w = want(c); for (let i = 0; i < z.length; i++) m = Math.max(m, Math.abs(z[i] - w(i))); } return m; };
      const start = far(await play(0, 192000), (c) => { const a = P.getChannelData(c), b = F.getChannelData(c); return (i) => (i < P.length ? a[i] : b[i]); });
      // From just before the end, over the join and past where the opening stopped.
      const join = far(await play(N - 4800, 196800), (c) => { const b = F.getChannelData(c); return (i) => b[(N - 4800 + i) % N]; });
      let echo = 0, own = 0; for (let i = 0; i < 12000; i++) { echo += F.getChannelData(0)[i] ** 2; own += (F.getChannelData(0)[i] - P.getChannelData(0)[i]) ** 2; }
      let step = 0; for (let i = P.length - 24000; i < P.length; i++) step = Math.max(step, Math.abs(P.getChannelData(0)[i] - F.getChannelData(0)[i]));
      return { start, join, tail: own / echo, step }; });
    want(seam.start < 1e-3, `the start plays ${seam.start} away from the opening and the loop`); want(seam.join < 1e-3, `the join plays ${seam.join} away from the file`);
    want(seam.tail > 0.05, "the opening still has the last chorus in it"); want(seam.step < 1e-3, `the opening ends ${seam.step} away from the loop`);
    step = "stop"; await p.click("#play"); want(!(await p.evaluate(() => window.loopPage.state.playing)), "stop does not stop");
    want([...hosts].every((h) => h === new URL(url).host), `asks other sites: ${[...hosts]}`);
    console.log(`${engine}: ${bad.length ? `FAIL\n  ${bad.join("\n  ")}` : `ok (start within ${seam.start.toExponential(1)}, join within ${seam.join.toExponential(1)}, opening meets loop within ${seam.step.toExponential(1)})`}`);
  })()]); } catch (e) { bad.push(e.message); console.log(`${engine}: FAIL\n  ${bad.join("\n  ")}`); } finally { clearTimeout(late); await Promise.race([b.close(), new Promise((ok) => setTimeout(ok, 5000))]); }
  return !bad.length;
}
const good = (await Promise.all(["chromium", "firefox", "webkit"].map(run))).every(Boolean);
server.close(); console.log(good ? "CHECK PASS" : "CHECK FAIL"); process.exit(good ? 0 : 1);
