import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

const dbPath = join(process.cwd(), 'backend', 'weather.db');
const db = new DatabaseSync(dbPath);
const stmt = db.prepare('SELECT * FROM locations');
const rows = stmt.all();
console.log(JSON.stringify(rows, null, 2));
