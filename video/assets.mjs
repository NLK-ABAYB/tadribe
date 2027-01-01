// Illustrations et QR code, tirés de l'application.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const ts = require('typescript'), React = require('react'), { renderToStaticMarkup: r } = require('react-dom/server'), QR = require('qrcode')
const src = readFileSync(new URL('../src/components/brand/People.tsx', import.meta.url), 'utf8')
const js = ts.transpileModule(src, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const m = { exports: {} }
new Function('require', 'module', 'exports', 'React', js)((n) => (n.startsWith('@/') ? { cn: (...a) => a.join(' ') } : require(n)), m, m.exports, React)
const out = { group: r(React.createElement(m.exports.PeopleGroup)) }
for (const n of ['ines', 'paul', 'awa', 'samira', 'marc', 'lea']) out[n] = r(React.createElement(m.exports.PersonAvatar, { name: n }))
const q = QR.create('https://tadribe.fr', { errorCorrectionLevel: 'M' }).modules
let d = ''
for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.get(y, x)) d += `M${x} ${y}h1v1h-1z`
out.qr = `<svg viewBox="0 0 ${q.size} ${q.size}" shape-rendering="crispEdges"><path d="${d}" fill="#17302a"/></svg>`
writeFileSync(new URL('build/assets.js', import.meta.url), 'window.ART=' + JSON.stringify(out))
for (const [a, b] of [['bricolage-grotesque', 'bricolage-grotesque-latin-opsz-normal'], ['figtree', 'figtree-latin-wght-normal']])
  copyFileSync(new URL(`../node_modules/@fontsource-variable/${a}/files/${b}.woff2`, import.meta.url), new URL(`build/${a}.woff2`, import.meta.url))
