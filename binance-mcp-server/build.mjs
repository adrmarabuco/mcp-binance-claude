import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outfile: 'dist/index.js',
  external: [
    '@modelcontextprotocol/sdk',
    'express',
    'axios',
    'zod',
    'crypto'
  ],
  sourcemap: false,
  minify: false
});

console.log('Build complete!');
