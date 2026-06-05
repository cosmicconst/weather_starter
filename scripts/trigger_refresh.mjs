import request from 'supertest';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

const { createApp } = await import('../backend/src/server.js');

async function run() {
  const app = await createApp({ serveFrontend: false, enableRequestLogging: false });
  const dbPath = join(process.cwd(), 'backend', 'weather.db');
  const db = new DatabaseSync(dbPath);
  const rows = db.prepare('SELECT id FROM locations').all();
  if (!rows || rows.length === 0) {
    console.log('No locations to refresh');
    return;
  }

  for (const r of rows) {
    const id = r.id;
    console.log('Refreshing location', id);
    try {
      const res = await request(app).post(`/api/locations/${id}/refresh`).send();
      console.log('Status', res.status);
      if (res.body) console.log('Body', res.body);
    } catch (e) {
      console.error('Failed', e.message || e);
    }
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
