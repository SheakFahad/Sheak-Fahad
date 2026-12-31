/* Builds site/next/hero.js from hero.js. Three.js and esbuild are taken from the Darianagar project next door:
   node tools/next/build.mjs */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const kit = fileURLToPath(new URL('../../../darianagar-landing/', import.meta.url)), here = fileURLToPath(new URL('.', import.meta.url));
const { build } = createRequire(kit)('esbuild');
await build({ entryPoints: [here + 'hero.js'], outfile: fileURLToPath(new URL('../../site/next/hero.js', import.meta.url)), bundle: true, minify: true, format: 'esm', target: 'es2020', nodePaths: [kit + 'node_modules'], logLevel: 'info' });
