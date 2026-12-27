import fs from 'node:fs/promises';
import * as cheerio from 'cheerio';

const SOURCES = [
  { type: 'weapons', url: 'https://kamigame.jp/グラブル/武器一覧/index.html' },
  { type: 'summons', url: 'https://kamigame.jp/グラブル/召喚石一覧/index.html' }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function extractId(val = '') {
  const m = String(val).match(/(?:weapon|summon)[^0-9]*(\d{7,})|(\d{7,})/);
  return m ? (m[1] || m[2]) : '';
}

function extractNeed(text = '') {
  const m = text.match(
    /(?:必要本数|おすすめ本数|目標本数|作成目安|推奨本数)[^\n]{0,24}?(\d+(?:〜|~|-)?\d*本)/
  );
  return m ? m[1] : '';
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GBF-Dict-Updater/1.0)' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.text();
}

async function main() {
  const outPath = 'data/gbf_data.json';
  let data = { updated_at: '', weapons: {}, summons: {} };
  try {
    data = JSON.parse(await fs.readFile(outPath, 'utf8'));
  } catch (_) {}

  for (const src of SOURCES) {
    try {
      const html = await fetchHtml(src.url);
      const $ = cheerio.load(html);

      $('a, img').each((_, el) => {
        const $el = $(el);
        const name = ($el.attr('alt') || $el.attr('title') || $el.text() || '').trim();
        const raw = $el.attr('data-src') || $el.attr('src') || $el.attr('href') || '';
        const id = extractId(raw);
        if (!id || !name || name.length < 2 || name.length > 40) return;
        if (/^[a-z0-9_\-\/]+$/i.test(name)) return;

        const prev = data[src.type][id] || {};
        data[src.type][id] = {
          name: prev.name || name,
          need: prev.need || extractNeed($.root().text()) || ''
        };
      });
    } catch (e) {
      console.warn(`Skip ${src.url}:`, e.message);
    }
    await sleep(1500);
  }

  const count = Object.keys(data.weapons).length + Object.keys(data.summons).length;
  if (count === 0) {
    console.log('0件のため既存JSONを維持します。');
    return;
  }

  data.updated_at = new Date().toISOString();
  await fs.writeFile(outPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`更新完了: ${count}件`);
}

main();
