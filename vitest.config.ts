import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    pool: 'forks',
    fileParallelism: false,
    include: ['**/*.test.{ts,tsx}'],
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
    },
    projects: [
      {
        test: {
          name: 'backend',
          environment: 'node',
          include: ['backend/src/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'frontend',
          environment: 'jsdom',
          globals: true,
          include: ['frontend/src/**/*.test.{ts,tsx}'],
          setupFiles: ['frontend/src/test-setup.ts'],
        },
      },
    ],
  },
});
