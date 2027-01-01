// node render.mjs long|short [images/s] : images, voix, musique, sous-titres, puis MP4.
import { createRequire } from 'node:module'
import { spawn, execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
const { chromium } = createRequire(import.meta.url)('playwright')
const cut = process.argv[2] ?? 'long', FPS = +(process.argv[3] ?? 30), WORKERS = 4
const dir = new URL('build/', import.meta.url).pathname
const T = JSON.parse(readFileSync(`${dir}timing-${cut}.js`, 'utf8').split('=')[1])
const end = T.at(-1).at + T.at(-1).dur, frames = Math.round(end * FPS), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a])
const browser = await chromium.launch()
await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const a = Math.round((w * frames) / WORKERS), b = Math.round(((w + 1) * frames) / WORKERS)
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage()
  page.on('pageerror', (e) => { throw e })
  await page.goto(`file://${dir}../film.html?cut=${cut}`); await page.evaluate(() => window.ready)
  const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-threads', '1', '-pix_fmt', 'yuv420p', `${dir}part${w}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let f = a; f < b; f++) {
    await page.evaluate((t) => render(t), f / FPS)
    if (!enc.stdin.write(await page.screenshot({ type: 'jpeg', quality: 95 }))) await once(enc.stdin, 'drain')
  }
  enc.stdin.end(); await once(enc, 'close')
}))
await browser.close()
writeFileSync(`${dir}parts.txt`, Array.from({ length: WORKERS }, (_, w) => `file part${w}.mp4`).join('\n'))

const lines = T.flatMap((s) => s.lines.map((l, i) => ({ ...l, f: `${dir}voice/${s.id}-${i}.wav`, at: s.at + l.start })))
const n = lines.length
ff('-i', `${dir}music-${cut}.wav`, ...lines.flatMap((l) => ['-i', l.f]), '-filter_complex',
  lines.map((l, i) => `[${i + 1}]aresample=48000,adelay=${Math.round(l.at * 1000)}[l${i}]`).join(';') +
  `;${lines.map((_, i) => `[l${i}]`).join('')}amix=${n}:normalize=0,highpass=f=75,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=4200:t=q:w=1.2:g=1.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=160:makeup=2,aformat=channel_layouts=stereo,apad=whole_dur=${end},asplit[v][k];` +
  `[0]volume=-9dB,equalizer=f=2600:t=q:w=0.9:g=-3[m];[m][k]sidechaincompress=threshold=0.03:ratio=4:attack=60:release=650[d];[v][d]amix=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000[o]`,
  '-map', '[o]', '-t', String(end), `${dir}mix-${cut}.wav`)

const stamp = (t) => new Date(t * 1000).toISOString().slice(11, 23)
const cues = lines.flatMap((l) => {
  const text = l.text.replace('tadribe point fr', 'tadribe.fr'), mid = text.length / 2
  const near = (re) => [...text.matchAll(re)].map((m) => m.index + m[0].length).filter((i) => i > 12 && i < text.length - 12).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]
  const at = text.length > 58 ? (near(/[,:?.] /g) ?? near(/ /g)) : text.length
  const parts = [text.slice(0, at).trim(), text.slice(at).trim()].filter(Boolean); let t = l.at
  return parts.map((p) => { const d = (l.dur * p.length) / text.length, c = `${stamp(t)} --> ${stamp(t + d)}\n${p}`; t += d; return c })
})
const name = cut === 'long' ? 'tadribe' : 'tadribe-court', out = new URL('../public/video/', import.meta.url).pathname
writeFileSync(`${out}${name}.vtt`, 'WEBVTT\n\n' + cues.join('\n\n') + '\n')
ff('-f', 'concat', '-i', `${dir}parts.txt`, '-i', `${dir}mix-${cut}.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-g', String(FPS * 4), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-metadata', 'title=Tadribe', `${out}${name}.mp4`)
console.log(name, frames, 'images', end.toFixed(1), 's')
