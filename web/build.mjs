// Bundles the page, the 3D code and the font into one HTML file.
import { buildSync } from 'esbuild'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'
const here = p => fileURLToPath(new URL(p, import.meta.url))
const js = buildSync({ entryPoints: [here('src/main.js')], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'inline' }).outputFiles[0].text.replaceAll('</script', '<\\/script')
const f = fs.readFileSync(here('../node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2')).toString('base64')
fs.mkdirSync(here('dist'), { recursive: true }); fs.writeFileSync(here('dist/index.html'), fs.readFileSync(here('src/page.html'), 'utf8').replace('/*FONT*/', () => `@font-face{font-family:"Outfit Variable";font-weight:100 900;src:url(data:font/woff2;base64,${f}) format("woff2")}`).replace('/*CODE*/', () => js)); console.log(`web/dist/index.html: ${Math.round(fs.statSync(here('dist/index.html')).size / 1024)} KB`)
