import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'path';

const element = resolve(__dirname, 'src/flex-table.ts');

/** The page can lose the element without an error: a bare import of a module `sideEffects` does not list is dropped. */
const carriesTheElement: Plugin = {
  name: 'demo-carries-the-element',
  generateBundle(_, bundle) {
    const modules = Object.values(bundle).flatMap((file) => (file.type === 'chunk' ? file.moduleIds : []));
    if (!modules.some((id) => resolve(id) === element)) this.error('The demo does not register <flex-table>: import src/flex-table.ts.');
  },
};

export default defineConfig({
  plugins: [carriesTheElement],
  root: resolve(__dirname, 'demo'),
  base: '/flex-table/',
  build: {
    outDir: resolve(__dirname, 'demo-dist'),
    emptyOutDir: true,
  },
});
