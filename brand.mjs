#!/usr/bin/env node
// Проставляє бренд учня в шаблон сайту замість заглушок.
// node brand.mjs "Назва агенції" "ЗНАК" "telegram_username" "домен"
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteFiles, TOKENS } from './lib.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const fail = (text) => { console.error(`✖ ${text}`); process.exit(1); };

const [brandRaw, markRaw, telegramRaw, domainRaw] = process.argv.slice(2);
if (!domainRaw) {
  fail('Потрібно чотири значення:\n  node brand.mjs "Назва агенції" "ЗНАК" "telegram_username" "домен"\n'
    + 'Приклад:\n  node brand.mjs "Nova Models" "NM" "nova_manager" "novamodels.com"');
}

const brand = brandRaw.trim();
const mark = markRaw.trim().toUpperCase();
const telegram = telegramRaw.trim().replace(/^(https?:\/\/)?t\.me\//i, '').replace(/^@/, '');
const domain = domainRaw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');

// Значення потрапляють у код сторінок, тому символи, що ламають розмітку, не пропускаємо.
if (!/^[^<>{}"'`\\$]{2,40}$/.test(brand)) fail('Назва: від 2 до 40 символів, без лапок, дужок <>{} і знака $.');
if (!/^[^<>{}"'`\\$\s]{1,4}$/.test(mark)) fail('Знак: від 1 до 4 символів без пробілів, наприклад NM.');
if (!/^[A-Za-z0-9_]{5,32}$/.test(telegram)) fail('Telegram: логін без @, від 5 до 32 латинських літер, цифр або _.');
if (!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(domain)) fail('Домен: без https:// і без шляху, наприклад novamodels.com.');
if (/europe\s*agency|agency_eu|voltquay/i.test([brand, telegram, domain].join(' '))) {
  fail('Це дані Макса. Потрібні твої власні назва, Telegram і домен.');
}

const values = {
  BRAND_NAME_UPPER: brand.toUpperCase(),
  BRAND_NAME: brand,
  BRAND_MARK: mark,
  TELEGRAM_USERNAME: telegram,
  SITE_DOMAIN: domain,
};

let changed = 0;
for (const path of siteFiles(join(root, 'site'))) {
  const before = readFileSync(path, 'utf8');
  let after = before;
  for (const token of TOKENS) after = after.split(token).join(values[token]);
  if (after !== before) { writeFileSync(path, after); changed += 1; }
}

const example = join(root, 'creative', 'creatives.example.json');
const config = join(root, 'creative', 'creatives.json');
if (!existsSync(config) && existsSync(example)) {
  copyFileSync(example, config);
  writeFileSync(config, readFileSync(config, 'utf8').split('BRAND_NAME_UPPER').join(values.BRAND_NAME_UPPER));
  console.log('✔ Створено creative/creatives.json з твоїм брендом.');
}

if (changed === 0) console.log('Заглушок у сайті вже нема: бренд проставлено раніше. Щоб змінити назву, правте тексти вручну.');
else console.log(`✔ Бренд «${brand}» проставлено у ${changed} файлах сайту. Далі: node check.mjs`);
