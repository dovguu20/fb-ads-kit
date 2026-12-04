#!/usr/bin/env node
// Renders ad creatives from creatives.json: a 9:16 poster (941x1672) and a 4:5 feed version (941x1176) per creative.
// No npm install: needs only Node 20+ and Chrome, Edge or Chromium on this computer.
// Usage: node creative/render.mjs [config.json] [creative name ...]
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const cfgFile = path.resolve(args[0]?.endsWith('.json') ? args.shift() : path.join(here, 'creatives.json'));
const LAYOUTS = ['checklist', 'tiles', 'record', 'columns', 'icons'];

function fail(msg) { console.error('✗ ' + msg); process.exit(1); }

function findBrowser() {
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const list = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    ...pf.flatMap((d) => [`${d}\\Google\\Chrome\\Application\\chrome.exe`, `${d}\\Microsoft\\Edge\\Application\\msedge.exe`]),
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
  ].filter(Boolean);
  return list.find((p) => existsSync(p)) || fail('Не знайшла Chrome або Edge. Встанови Chrome або вкажи шлях у змінній CHROME_PATH.');
}

// One headless run returns the final DOM (for the page's own report in <title>), a second one takes the screenshot.
async function shoot(browser, url, file, w, h) {
  const base = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    `--window-size=${w},${h}`, '--force-device-scale-factor=1', '--virtual-time-budget=15000'];
  const { stdout } = await run(browser, [...base, '--dump-dom', url], { maxBuffer: 64 << 20 });
  const title = /<title>([^<]*)<\/title>/.exec(stdout)?.[1] || '';
  if (title === 'loading') throw new Error('сторінка не встигла завантажитись. Перевір інтернет: шрифти беруться з fonts.googleapis.com');
  if (!title.startsWith('done')) throw new Error(title.replace(/^error\s*/, '') || 'сторінка не завантажилась');
  rmSync(file, { force: true });
  await run(browser, [...base, `--screenshot=${file}`, url]);
  if (!existsSync(file)) throw new Error('браузер не зберіг картинку');
  return title;
}

if (!existsSync(cfgFile)) fail(`Нема файлу ${cfgFile}. Скопіюй creative/creatives.example.json у creative/creatives.json і заповни.`);
let cfg;
try { cfg = JSON.parse(readFileSync(cfgFile, 'utf8')); } catch (e) { fail(`${path.basename(cfgFile)}: зламаний JSON (${e.message})`); }
for (const k of ['brand', 'headline', 'subline']) if (!String(cfg[k] || '').trim()) fail(`creatives.json: порожнє поле "${k}"`);
if (!Array.isArray(cfg.pay) || cfg.pay.length !== 2) fail('creatives.json: "pay" має бути з двох рядків, наприклад ["З/П ОТ *2000$* ДО *7000$*", "В МЕСЯЦ И БОЛЬШЕ"]');
if (!Array.isArray(cfg.creatives) || !cfg.creatives.length) fail('creatives.json: список "creatives" порожній');

const dir = path.dirname(cfgFile);
const out = path.resolve(dir, cfg.out || 'out');
const tmp = path.join(out, '.tmp');
for (const d of ['9x16', '4x5', '.tmp']) mkdirSync(path.join(out, d), { recursive: true });
const browser = findBrowser();
const template = readFileSync(path.join(here, 'poster.html'), 'utf8');
const wanted = args.length ? cfg.creatives.filter((c) => args.includes(c.name)) : cfg.creatives;
if (!wanted.length) fail(`Нема креативів з такими назвами. Є: ${cfg.creatives.map((c) => c.name).join(', ')}`);

let bad = 0;
for (const c of wanted) {
  try {
    if (!/^[\wЀ-ӿ .-]+$/.test(c.name || '')) throw new Error('поле "name" має бути простою назвою без косих рисок');
    if (!LAYOUTS.includes(c.layout)) throw new Error(`невідомий "layout": ${c.layout}. Доступні: ${LAYOUTS.join(', ')}`);
    if (!String(c.cta || '').trim()) throw new Error('порожнє поле "cta" (нижня смуга)');
    const photo = path.resolve(dir, c.photo || '');
    if (!c.photo || !existsSync(photo)) throw new Error(`нема фото ${c.photo || '(поле "photo" порожнє)'}`);
    const { creatives, ...common } = cfg;
    const page = path.join(tmp, `${c.name}.html`);
    const inject = JSON.stringify({ ...common, creative: c, photoUrl: pathToFileURL(photo).href }).replace(/</g, '\\u003c');
    writeFileSync(page, template.replace('/*CONFIG*/', () => `const CFG = ${inject};`));
    const tall = path.join(out, '9x16', `${c.name}.png`);
    const title = await shoot(browser, pathToFileURL(page).href, tall, 941, 1672);
    await shoot(browser, `${pathToFileURL(path.join(here, 'feed.html')).href}?src=${encodeURIComponent(pathToFileURL(tall).href)}`, path.join(out, '4x5', `${c.name}.png`), 941, 1176);
    const over = Number(/over=(-?\d+)/.exec(title)?.[1]);
    const font = /font=(\w+)/.exec(title)?.[1];
    if (over > 1) { bad++; console.error(`✗ ${c.name}: текст не влазить, нижня смуга виїхала за край на ${over}px. Скороти пункти або прибери один.`); }
    else console.log(`✓ ${c.name}  (шрифт заголовка: ${font === 'druk' ? 'Druk Cyr' : 'Sofia Sans Extra Condensed'})`);
  } catch (e) { bad++; console.error(`✗ ${c.name || '(без назви)'}: ${e.message}`); }
}
rmSync(tmp, { recursive: true, force: true });
console.log(`\nГотово: ${wanted.length - bad} з ${wanted.length}. Папка: ${out}`);
process.exit(bad ? 1 : 0);
