// Records short vertical videos (1080x1920 MP4) of real cashfigure calculators.
// Usage: node video/record.mjs [baseUrl] [id ...]
//   baseUrl defaults to http://localhost:5055 (run `npx serve -l 5055 dist` after `npm run build`).
// Each idea in video/ideas.json becomes out/videos/<id>.mp4 plus <id>.txt (caption + hashtags).
// Needs Playwright (npm i --no-save playwright) and ffmpeg.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeTrack, pickMood } from './music.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, '..', 'out', 'videos');
const [base = 'http://localhost:5055', ...only] = process.argv.slice(2);
const ideas = JSON.parse(readFileSync(join(ROOT, 'ideas.json'), 'utf8'))
  .filter((i) => !only.length || only.includes(i.id));

// 540x960 CSS px at 2x = 1080x1920.
const VIEW = { width: 540, height: 960 };
const SCALE = 2;
// The video fills the whole screen, but on phones Instagram, TikTok and YouTube draw their buttons and text over the
// top, the bottom and the right edge. The hook, the field being filled and the result stay between SAFE.top and
// SAFE.bottom (CSS px; double them for video pixels). SAFE.top also clears Instagram's 3:4 crop on the profile grid.
const SAFE = { top: 125, bottom: 800, side: 34 };
const PAGE_WIDTH = 400; // the calculator is laid out like a phone, then zoomed to the full width
const ZOOM = VIEW.width / PAGE_WIDTH;
const FONT = 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif';

const STAGE_HTML = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;overflow:hidden;background:#2F4423;color:#FFFDF8;font-family:${FONT}}
  body{display:flex;flex-direction:column}
  #bar{flex:none;position:relative;z-index:2;padding:${SAFE.top}px ${SAFE.side}px 18px;background:#2F4423;box-shadow:0 6px 18px rgba(0,0,0,.25)}
  .h1{font-size:40px;font-weight:800;line-height:1.1;letter-spacing:-.015em}
  .h2{font-size:22px;font-weight:600;line-height:1.25;margin-top:8px;color:#E7EFD9;opacity:0;transform:translateY(6px);transition:all .45s}
  .two .h2{opacity:1;transform:none}
  #view{flex:1;min-height:0;position:relative;overflow:hidden;background:#FFFDF8}
  iframe{position:absolute;inset:0 auto auto 0;border:0;width:${PAGE_WIDTH}px;transform-origin:0 0;transform:scale(${ZOOM})}
  #end{position:fixed;inset:0;z-index:1;background:#2F4423;opacity:0;transition:opacity .35s;padding:0 ${SAFE.side}px ${VIEW.height - SAFE.bottom}px;
    display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  #end.on{opacity:1}
  #end .lab{font-size:25px;font-weight:600;color:#E7EFD9}
  #end .big{font-size:78px;font-weight:900;line-height:1.05;margin:14px 0;letter-spacing:-.02em;white-space:nowrap;transform:scale(.8);transition:transform .55s cubic-bezier(.2,1.6,.4,1)}
  #end.on .big{transform:none}
  #end .sub{font-size:24px;font-weight:600}
  #end .ask{margin-top:34px;opacity:0;transform:translateY(10px);transition:all .4s}
  #end.asking .ask{opacity:1;transform:none}
  #end .q{font-size:35px;font-weight:800;line-height:1.15;color:#F2BE5C;text-wrap:balance}
  #end .cta{margin-top:8px;font-size:21px;font-weight:600;color:#E7EFD9}
  #end .url{margin-top:30px;font-size:30px;font-weight:800;background:#FFFDF8;color:#2F4423;padding:10px 24px;border-radius:14px}
  #intro{position:fixed;inset:0;z-index:3;background:#2F4423;padding:${SAFE.top}px ${SAFE.side}px ${VIEW.height - SAFE.bottom}px;transition:opacity .3s;
    display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  #intro .big{font-size:190px;font-weight:900;line-height:1;letter-spacing:-.04em;white-space:nowrap}
  #intro .rest{margin-top:18px;font-size:42px;font-weight:700;line-height:1.15;color:#F2BE5C;text-wrap:balance}
  #intro.go .big{transform:scale(1.07);transition:transform 1.4s ease-out}
  #intro.off{opacity:0}
</style>
<div id="intro"><div class="big"></div><div class="rest"></div></div>
<div id="bar"><div class="h1"></div><div class="h2"></div></div>
<div id="view"><iframe></iframe></div>
<div id="end"><div class="lab"></div><div class="big"></div><div class="sub"></div><div class="ask"><div class="q"></div><div class="cta">Answer in the comments</div></div><div class="url">cashfigure.com</div></div>`;

const PAGE_CSS = `
  html,body{overflow-x:clip!important}
  html{scroll-padding:12px 0 ${Math.round((VIEW.height - SAFE.bottom) / ZOOM)}px;scrollbar-width:none}
  header,.site-header,.nx,.crumbs,nav[aria-label=Breadcrumb]{visibility:hidden}
  .results .headline strong{font-size:42px!important;white-space:nowrap}
  .cfv-hit{outline:4px solid #E3A43A!important;outline-offset:4px;border-radius:10px;transition:outline-color .3s}
  input.cfv-typing{box-shadow:0 0 0 4px rgba(227,164,58,.6)!important}
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fill = (tpl, outs) => tpl.replace(/\{(\w+)\}/g, (_, k) => outs[k] ?? '');

async function record(browser, idea) {
  const tmp = join(OUT, '.tmp-' + idea.id);
  mkdirSync(tmp, { recursive: true });
  const ctx = await browser.newContext({
    viewport: VIEW, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true,
  });
  const page = await ctx.newPage();
  // The calculator runs in an iframe of a stage page on the same origin.
  await page.route('**/__stage', (r) => r.fulfill({ contentType: 'text/html', body: STAGE_HTML }));
  await page.goto(base + '/__stage');
  await page.evaluate(({ intro, question, hook, hook2, src, zoom }) => {
    document.querySelector('.h1').textContent = hook;
    document.querySelector('.h2').textContent = hook2 || '';
    const first = document.getElementById('intro'), num = first.querySelector('.big');
    num.textContent = intro.big;
    first.querySelector('.rest').textContent = intro.rest;
    for (let px = 190; px > 60 && num.offsetWidth > 430; px -= 2) num.style.fontSize = px + 'px';
    document.querySelector('#end .q').textContent = question;
    const frame = document.querySelector('iframe');
    frame.style.height = document.getElementById('view').offsetHeight / zoom + 'px';
    frame.src = src;
  }, { ...idea, src: base + idea.path, zoom: ZOOM });
  await page.waitForLoadState('networkidle');
  const calc = await (await page.$('iframe')).contentFrame();
  await calc.waitForLoadState('load');
  await calc.addStyleTag({ content: PAGE_CSS });
  await calc.evaluate(() => document.querySelector('.calc-card, form.calc')?.scrollIntoView({ block: 'start' }));
  await sleep(400);
  // Chrome's screencast gives frames in device pixels (1080x1920); Playwright's recordVideo would not.
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = join(tmp, String(n++).padStart(5, '0') + '.jpg');
    writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ file, t: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });

  // The big number fills the very first frame, then gives way to the calculator.
  await page.evaluate(() => document.getElementById('intro').classList.add('go'));
  await sleep(1300);
  await page.evaluate(() => document.getElementById('intro').classList.add('off'));
  await sleep(700);
  await page.evaluate(() => document.getElementById('bar').classList.add('two'));
  await sleep(1300);

  for (const s of idea.steps) {
    if (s.type) {
      const el = calc.locator(s.type);
      await el.evaluate((e) => e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
      await el.evaluate((e) => e.classList.add('cfv-typing'));
      await el.click();
      await el.fill('');
      await el.pressSequentially(s.value, { delay: 110 });
      await el.evaluate((e) => { e.classList.remove('cfv-typing'); e.dispatchEvent(new Event('change', { bubbles: true })); });
      await sleep(350);
    } else if (s.select) {
      const el = calc.locator(s.select);
      await el.evaluate((e) => e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
      await el.selectOption(s.value);
      await sleep(500);
    }
  }

  await calc.evaluate(({ sel, covered }) => {
    const el = document.querySelector(sel);
    const box = el.closest('.results') || el;
    // Show the results from the top, unless the highlighted number would be left out of view.
    const below = el.getBoundingClientRect().bottom - box.getBoundingClientRect().top + 24 > innerHeight - covered;
    (below ? el : box).scrollIntoView({ block: below ? 'center' : 'start', behavior: 'smooth' });
    el.classList.add('cfv-hit');
  }, { sel: idea.focus, covered: (VIEW.height - SAFE.bottom) / ZOOM });
  await sleep(2200);

  const outs = await calc.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('[data-out]')].map((e) => [e.dataset.out, e.textContent.trim()])));
  const r = idea.reveal;
  const tReveal = Date.now() / 1000;
  await page.evaluate(({ label, big, sub, pad }) => {
    const end = document.getElementById('end'), num = end.querySelector('.big');
    end.querySelector('.lab').textContent = label;
    num.textContent = big;
    end.querySelector('.sub').textContent = sub;
    for (let px = 78; px > 30 && num.offsetWidth > end.clientWidth - pad; px -= 2) num.style.fontSize = px + 'px';
    end.style.top = document.getElementById('bar').offsetHeight + 'px'; // the hook stays on screen above the result
    end.classList.add('on');
  }, { label: r.label, big: outs[r.out], sub: fill(r.sub || '', outs), pad: 120 }); // room for TikTok's buttons on the right
  await sleep(1700);
  await page.evaluate(() => document.getElementById('end').classList.add('asking'));
  await sleep(3300);

  await cdp.send('Page.stopScreencast');
  const tEnd = Date.now() / 1000;
  await ctx.close();
  // Frames only arrive when the screen changes, so each one is held until the next.
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${((frames[i + 1]?.t ?? tEnd) - f.t).toFixed(3)}`);
  list.push(`file '${frames.at(-1).file}'`);
  writeFileSync(join(tmp, 'list.txt'), list.join('\n') + '\n');
  const length = tEnd - frames[0].t;
  const wav = join(tmp, 'music.wav');
  writeFileSync(wav, makeTrack({ length, reveal: tReveal - frames[0].t, mood: pickMood(idea.id) }));
  const mp4 = join(OUT, idea.id + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'list.txt'),
    '-i', wav, '-t', length.toFixed(3),
    '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x2F4423,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
    '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4]);
  rmSync(tmp, { recursive: true, force: true });

  const caption = `${idea.hook} ${idea.hook2 || ''}\n\n${idea.caption}\n\n${idea.question} 👇\n\n${idea.tags || ''}\n\nhttps://cashfigure.com${idea.path}\n\nResult shown: ${r.label}: ${outs[r.out]} (${fill(r.sub || '', outs)})\n`;
  writeFileSync(join(OUT, idea.id + '.txt'), caption);
  return { id: idea.id, result: outs[r.out] };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const idea of ideas) console.log(await record(browser, idea));
await browser.close();
