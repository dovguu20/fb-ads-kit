// Спільне для brand.mjs і check.mjs: обхід текстових файлів сайту.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SKIP = new Set(['node_modules', 'dist', '.wrangler', '.vinext', '.next', 'package-lock.json']);
const TEXT = /\.(ts|tsx|css|md|json|svg|html|mjs)$/;

export function siteFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...siteFiles(path));
    else if (TEXT.test(name)) out.push(path);
  }
  return out;
}

// Порядок важливий: BRAND_NAME_UPPER містить у собі BRAND_NAME.
export const TOKENS = ['BRAND_NAME_UPPER', 'BRAND_NAME', 'BRAND_MARK', 'TELEGRAM_USERNAME', 'SITE_DOMAIN'];
