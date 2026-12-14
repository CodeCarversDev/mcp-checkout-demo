import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Bundles the card into one self-contained HTML file: dist/card/mcp-app.html. */
export default defineConfig({
  root: 'card',
  plugins: [viteSingleFile()],
  build: {
    outDir: '../dist/card',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: { input: new URL('./card/mcp-app.html', import.meta.url).pathname },
  },
});
