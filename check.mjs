#!/usr/bin/env node
// Самоперевірка комплекту перед публікацією.
//   node check.mjs                       перевірка файлів
//   node check.mjs --own-numbers         цифри на сайті справді мої, не лаятись на збіг із прикладом
//   node check.mjs --site <папка>        якщо робоча копія сайту лежить не в site/
//   node check.mjs --live https://домен  перевірка вже опублікованого сайту
//   node check.mjs --live https://домен --lead   ще й надіслати пробну заявку (тільки в Telegram)
//   node check.mjs --live https://домен --lead --meta   пробна заявка з подією в Meta; спершу задай секрет META_TEST_EVENT_CODE
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteFiles, TOKENS } from './lib.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const errors = [];
const notes = [];

// Чужі дані: бренд, контакти і сервер автора прикладу.
const FOREIGN = /europe\s*agency|agency_eu|voltquay/i;
// Цифри автора прикладу. Учень ставить свої.
const SAMPLE_NUMBERS = /27[\s\u00a0]?000|(?<!\d)3000\$|(?<!\d)10[\s\u00a0]?000\$|200\+|6 лет/;

export function scanText(text, { ownNumbers = false } = {}) {
  const found = [];
  for (const token of TOKENS) if (text.includes(token)) { found.push(`заглушка ${token}`); break; }
  const foreign = text.match(FOREIGN);
  if (foreign) found.push(`чужі дані «${foreign[0]}»`);
  const number = !ownNumbers && text.match(SAMPLE_NUMBERS);
  if (number) found.push(`цифра з прикладу «${number[0]}»`);
  if (/X{4}|XX XXX/.test(text)) found.push('незаповнена цифра XXXX');
  return found;
}

if (args.includes('--selftest')) {
  assert.deepEqual(scanText('<b>Nova Models</b> 150 моделей'), []);
  assert.equal(scanText('title: BRAND_NAME_UPPER')[0], 'заглушка BRAND_NAME_UPPER');
  assert.equal(scanText('пиши @Agency_EU')[0], 'чужі дані «Agency_EU»');
  assert.equal(scanText('EUROPE  AGENCY').length, 1);
  assert.equal(scanText('ЗП нашей модели: 27 000$+')[0], 'цифра з прикладу «27 000»');
  assert.deepEqual(scanText('200+ моделей', { ownNumbers: true }), []);
  assert.equal(scanText('З/П ОТ *XXXX$*')[0], 'незаповнена цифра XXXX');
  assert.equal(scanText('от 3000$ до 10000$')[0], 'цифра з прикладу «3000$»');
  assert.deepEqual(scanText('от 13000$ · Top Models 24 · © Nova Models 2026'), []);
  console.log('✔ selftest пройдено');
  process.exit(0);
}

function checkFiles() {
  const ownNumbers = args.includes('--own-numbers');
  const siteIndex = args.indexOf('--site');
  const siteDir = siteIndex >= 0 ? resolve(args[siteIndex + 1] || '') : join(root, 'site');
  if (!existsSync(join(siteDir, 'content', 'site.ts'))) { errors.push(`${siteDir}  це не папка сайту комплекту`); return; }
  for (const path of siteFiles(siteDir)) {
    if (relative(siteDir, path).startsWith('tests')) continue;
    const lines = readFileSync(path, 'utf8').split('\n');
    lines.forEach((line, index) => {
      for (const problem of scanText(line, { ownNumbers })) {
        errors.push(`${relative(root, path)}:${index + 1}  ${problem}`);
      }
    });
  }

  const hosting = JSON.parse(readFileSync(join(siteDir, '.openai', 'hosting.json'), 'utf8'));
  if (!hosting.project_id) notes.push('Сайт ще не створено в OpenAI Sites (у .openai/hosting.json нема project_id). До першої публікації це нормально.');

  const configPath = join(root, 'creative', 'creatives.json');
  if (!existsSync(configPath)) {
    notes.push('Нема creative/creatives.json: креативи ще не налаштовано.');
    return;
  }
  let config;
  try { config = JSON.parse(readFileSync(configPath, 'utf8')); } catch (error) {
    errors.push(`creative/creatives.json  не читається як JSON: ${error.message}`);
    return;
  }
  // Сайт перевіряють раніше, ніж роблять креативи. Поки нема жодного фото, креативи ще не починали.
  const hasPhoto = (creative) => Boolean(creative.photo) && existsSync(join(root, 'creative', creative.photo));
  if (!(config.creatives || []).some(hasPhoto)) {
    notes.push('Креативи ще не зроблені: у creative/photos нема фото. Сайт це не блокує.');
    return;
  }
  for (const problem of scanText(JSON.stringify(config), { ownNumbers })) errors.push(`creative/creatives.json  ${problem}`);
  for (const creative of config.creatives) {
    if (!hasPhoto(creative)) errors.push(`creative/creatives.json  креатив «${creative.name}»: нема фото ${creative.photo || '(не вказано)'}`);
  }
}

async function checkLive(origin) {
  const base = origin.replace(/\/+$/, '');
  if (!/^(https:\/\/[^/]+|http:\/\/localhost(:\d+)?)$/.test(base)) { errors.push('Адреса для --live має бути виду https://домен'); return; }
  const get = async (path) => {
    try { return await fetch(base + path, { redirect: 'follow', signal: AbortSignal.timeout(20_000) }); }
    catch (error) { errors.push(`${path}  сайт не відповідає: ${error.message}`); return null; }
  };

  const health = await get('/api/health');
  const healthBody = health && await health.json().catch(() => null);
  if (health && !healthBody?.ok) errors.push('/api/health  база заявок не готова');

  for (const path of ['/', '/privacy', '/terms', '/data-deletion']) {
    const page = await get(path);
    if (!page) continue;
    if (!page.ok) { errors.push(`${path}  відповідь ${page.status}`); continue; }
    for (const problem of scanText(await page.text(), { ownNumbers: args.includes('--own-numbers') })) {
      errors.push(`${path}  ${problem}`);
    }
  }

  if (!args.includes('--lead') || errors.length) return;
  // Той самий Telegram двічі за 6 годин сайт вважає дублем, тому логін щоразу інший.
  const telegram = `kit_test_${Math.random().toString(36).slice(2, 10)}`;
  const meta = args.includes('--meta');
  const response = await fetch(`${base}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      name: 'Тест комплекту', age: 21, country: 'UA', telegram, experience: 'none',
      message: 'Пробна заявка від check.mjs, можна видалити', language: 'ru',
      adultConfirmed: true, privacyConsent: true, landingVariant: 'kit-check',
      // Без --meta подія в Meta не йде взагалі, з --meta йде завжди, незалежно від країни.
      analyticsConsent: meta, metaMeasurementOptOut: !meta,
    }),
  }).catch((error) => ({ ok: false, status: 0, json: async () => ({ error: error.message }) }));
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    const hint = result.error === 'service_unavailable' ? ' (не задано секрет LEAD_IP_SALT)' : '';
    errors.push(`/api/leads  заявку не прийнято: ${response.status} ${result.error || ''}${hint}`);
  } else {
    notes.push(`Пробну заявку прийнято (@${telegram}). Перевір очима: вона має прийти в Telegram протягом хвилини.`
      + (meta ? ' Подія Lead має зʼявитись в Events Manager на вкладці Test Events.' : ' Подію в Meta ця перевірка не надсилала.'));
  }
}

const liveIndex = args.indexOf('--live');
if (liveIndex >= 0) await checkLive(args[liveIndex + 1] || '');
else checkFiles();

for (const note of notes) console.log(`• ${note}`);
if (errors.length) {
  console.error(`\n✖ Знайдено проблем: ${errors.length}`);
  for (const error of errors.slice(0, 60)) console.error(`  ${error}`);
  if (errors.length > 60) console.error(`  … і ще ${errors.length - 60}`);
  if (errors.some((error) => error.includes('цифра з прикладу'))) {
    console.error('\nЦифри з прикладу заміни на свої. Якщо якась справді збігається з твоєю, запусти з --own-numbers.');
  }
  process.exit(1);
}
console.log('✔ Перевірку пройдено.');
