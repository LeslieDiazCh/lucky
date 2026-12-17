import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['nucleo/pruebas/**/*.test.ts', 'servidor/pruebas/**/*.test.ts'], testTimeout: 30000, hookTimeout: 60000 } });
