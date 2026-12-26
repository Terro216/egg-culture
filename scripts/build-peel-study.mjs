// Build on the development host with the project's existing dependencies.
import { build } from 'esbuild';
await build({entryPoints:['src/features/PeelStudy/study.js'],outfile:'public/drafts/peel-atelier-9c42/peel.js',bundle:true,format:'esm',target:['es2022'],minify:true,legalComments:'eof'});
