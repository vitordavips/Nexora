import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
      DATABASE_URL: process.env['DATABASE_URL'] ?? 'mysql://test:test@localhost:3306/test',
    },
  },
});
