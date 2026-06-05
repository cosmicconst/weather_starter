import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  // Keep `dialect` for compatibility with this repo's `drizzle-kit` version
  dialect: 'sqlite',
  schema: './backend/src/schema.ts',
  out: './backend/drizzle',
  dbCredentials: {
    // Use a `file:` connection string for SQLite by default. If you set
    // `DATABASE_PATH` externally you may provide a full connection string.
    // Use `url` for compatibility with the installed `drizzle-kit` types.
    url: process.env.DATABASE_PATH ?? 'file:./backend/weather.db',
  },
});
