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

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, '..', 'out', 'videos');
const [base = 'http://localhost:5055', ...only] = process.argv.slice(2);
const ideas = JSON.parse(readFileSync(join(ROOT, 'ideas.json'), 'utf8'))
  .filter((i) => !only.length || only.includes(i.id));

// 415x738 CSS px at 2.6x = 1080x1920: phone layout, sharp text.
const VIEW = { width: 415, height: 738 };
const SCALE = 1080 / 415;
const BAR = 190; // height of the hook banner in CSS px

const OVERLAY_CSS = `
  #cfv-bar{position:fixed;inset:0 0 auto 0;height:${BAR}px;z-index:99999;background:#2F4423;color:#FFFDF8;
    display:flex;flex-direction:column;justify-content:center;padding:0 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
    box-shadow:0 6px 18px rgba(0,0,0,.25)}
  #cfv-bar .h1{font-size:33px;font-weight:800;line-height:1.12;letter-spacing:-.01em}
  #cfv-bar .h2{font-size:20px;font-weight:600;line-height:1.25;margin-top:8px;color:#E7EFD9;opacity:0;transform:translateY(6px);transition:all .45s}
  #cfv-bar.two .h2{opacity:1;transform:none}
  #cfv-bar .site{position:absolute;right:16px;bottom:10px;font-size:13px;font-weight:700;opacity:.75}
  html,body{overflow-x:clip!important}
  html{scroll-padding-top:${BAR + 12}px}
  body{padding-top:${BAR}px!important}
  header,.site-header,.nx,.crumbs,nav[aria-label=Breadcrumb]{visibility:hidden}
  .cfv-hit{outline:4px solid #E3A43A!important;outline-offset:6px;border-radius:10px;transition:outline-color .3s}
  input.cfv-typing{box-shadow:0 0 0 4px rgba(227,164,58,.6)!important}
  #cfv-end{position:fixed;inset:0;z-index:100000;background:#2F4423;color:#FFFDF8;display:flex;flex-direction:column;
    align-items:center;justify-content:center;text-align:center;padding:30px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
    opacity:0;transition:opacity .5s}
  #cfv-end.on{opacity:1}
  #cfv-end .lab{font-size:21px;font-weight:600;color:#E7EFD9}
  #cfv-end .big{font-size:58px;font-weight:900;line-height:1.05;margin:14px 0;letter-spacing:-.02em;transform:scale(.85);transition:transform .6s cubic-bezier(.2,1.6,.4,1)}
  #cfv-end.on .big{transform:none}
  #cfv-end .sub{font-size:20px;font-weight:600}
  #cfv-end .cta{margin-top:56px;font-size:18px;color:#E7EFD9}
  #cfv-end .url{margin-top:8px;font-size:30px;font-weight:800;background:#FFFDF8;color:#2F4423;padding:10px 22px;border-radius:12px}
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
  await page.goto(base + idea.path, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: OVERLAY_CSS });
  await page.evaluate(({ hook, hook2 }) => {
    const bar = document.createElement('div');
    bar.id = 'cfv-bar';
    bar.innerHTML = '<div class="h1"></div><div class="h2"></div><div class="site">cashfigure.com</div>';
    bar.querySelector('.h1').textContent = hook;
    bar.querySelector('.h2').textContent = hook2 || '';
    document.body.append(bar);
    // Long hooks: shrink the text until both lines fit in the banner.
    bar.classList.add('two');
    const h1 = bar.querySelector('.h1'), h2 = bar.querySelector('.h2');
    for (let px = 33; px > 22 && h1.offsetHeight + h2.offsetHeight + 8 > 150; px -= 1) h1.style.fontSize = px + 'px';
    bar.classList.remove('two');
    document.querySelector('.calc-card, form.calc')?.scrollIntoView({ block: 'start' });
  }, idea);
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

  await sleep(1300);
  await page.evaluate(() => document.getElementById('cfv-bar').classList.add('two'));
  await sleep(1500);

  for (const s of idea.steps) {
    if (s.type) {
      const el = page.locator(s.type);
      await el.scrollIntoViewIfNeeded();
      await el.evaluate((e) => e.classList.add('cfv-typing'));
      await el.click();
      await el.fill('');
      await el.pressSequentially(s.value, { delay: 110 });
      await el.evaluate((e) => { e.classList.remove('cfv-typing'); e.dispatchEvent(new Event('change', { bubbles: true })); });
      await sleep(350);
    } else if (s.select) {
      const el = page.locator(s.select);
      await el.scrollIntoViewIfNeeded();
      await el.selectOption(s.value);
      await sleep(500);
    }
  }

  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const box = el.closest('.results') || el;
    box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    el.classList.add('cfv-hit');
  }, idea.focus);
  await sleep(2200);

  const outs = await page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('[data-out]')].map((e) => [e.dataset.out, e.textContent.trim()])));
  const r = idea.reveal;
  await page.evaluate(({ label, big, sub }) => {
    const end = document.createElement('div');
    end.id = 'cfv-end';
    end.innerHTML = '<div class="lab"></div><div class="big"></div><div class="sub"></div><div class="cta">Try your own numbers</div><div class="url">cashfigure.com</div>';
    end.querySelector('.lab').textContent = label;
    end.querySelector('.big').textContent = big;
    end.querySelector('.sub').textContent = sub;
    document.body.append(end);
    requestAnimationFrame(() => requestAnimationFrame(() => end.classList.add('on')));
  }, { label: r.label, big: outs[r.out], sub: fill(r.sub || '', outs) });
  await sleep(3800);

  await cdp.send('Page.stopScreencast');
  const tEnd = Date.now() / 1000;
  await ctx.close();
  // Frames only arrive when the screen changes, so each one is held until the next.
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${((frames[i + 1]?.t ?? tEnd) - f.t).toFixed(3)}`);
  list.push(`file '${frames.at(-1).file}'`);
  writeFileSync(join(tmp, 'list.txt'), list.join('\n') + '\n');
  const mp4 = join(OUT, idea.id + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'list.txt'),
    '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
    '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x2F4423,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
    '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', mp4]);
  rmSync(tmp, { recursive: true, force: true });

  const caption = `${idea.hook} ${idea.hook2 || ''}\n\n${idea.caption}\n\n${idea.tags || ''}\n\nhttps://cashfigure.com${idea.path}\n\nResult shown: ${r.label}: ${outs[r.out]} (${fill(r.sub || '', outs)})\n`;
  writeFileSync(join(OUT, idea.id + '.txt'), caption);
  return { id: idea.id, result: outs[r.out] };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const idea of ideas) console.log(await record(browser, idea));
await browser.close();
