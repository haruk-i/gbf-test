import fs from 'node:fs/promises';

const OUT_PATH = 'data/gbf_data.json';

function parseIds(text = '') {
  return Array.from(new Set((String(text).match(/\b\d{7,}\b/g) || [])));
}

async function main() {
  const title = process.env.ISSUE_TITLE || '';
  const body = process.env.ISSUE_BODY || '';
  const combined = `${title}\n${body}`;

  const kind = /\bsummons?\b|召喚/i.test(combined) ? 'summons' : 'weapons';
  const ids = parseIds(combined);

  let data = { updated_at: '', weapons: {}, summons: {} };
  try {
    const cur = JSON.parse(await fs.readFile(OUT_PATH, 'utf8'));
    data = {
      updated_at: cur.updated_at || '',
      weapons: cur.weapons || {},
      summons: cur.summons || {}
    };
  } catch {}

  let added = 0;
  for (const id of ids) {
    if (!data[kind][id]) {
      data[kind][id] = { name: '', need: '' };
      added++;
    }
  }

  if (added === 0) {
    console.log('No new IDs to add.');
    return;
  }

  data.updated_at = new Date().toISOString();
  await fs.writeFile(OUT_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Added ${added} IDs to ${kind}.`);
}

main();
