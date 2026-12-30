import { build } from 'esbuild';

await build({
  entryPoints: ['src/index.ts'],
  outfile: 'dist/henmiss.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  // some dependencies are CommonJS and call require for the modules of Node.js
  banner: { js: `import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);` },
  // SignalR loads its own fetch and WebSocket in a way that no bundler can follow, but only
  // if it detects Node.js. This hides Node.js, so it uses the built-in ones.
  define: { 'process.release.name': '"bundle"' },
});
