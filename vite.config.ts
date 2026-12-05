import { defineConfig } from 'vite';

export default defineConfig({
  base: "unilim.modani.ocean",
  build: {
    target: 'esnext',
  },
  server: {
    host: true,
  },
});
