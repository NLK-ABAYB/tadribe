// node render.mjs long|short [images/s] : images, voix, musique, sous-titres, puis MP4.
import { createRequire } from 'node:module'
import { spawn, spawnSync, execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { once } from 'node:events'
const { chromium } = createRequire(import.meta.url)('playwright')
const cut = process.argv[2] ?? 'long', FPS = +(process.argv[3] ?? 30), WORKERS = 4
const dir = new URL('build/', import.meta.url).pathname
const T = JSON.parse(readFileSync(`${dir}timing-${cut}.js`, 'utf8').split('=')[1])
const end = T.at(-1).at + T.at(-1).dur, frames = Math.round(end * FPS), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a])
const name = cut === 'long' ? 'tadribe' : 'tadribe-court', out = new URL('../public/video/', import.meta.url).pathname
const audioOnly = process.argv.includes('--audio')
const browser = audioOnly ? null : await chromium.launch()
if (!audioOnly) await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const a = Math.round((w * frames) / WORKERS), b = Math.round(((w + 1) * frames) / WORKERS)
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage()
  page.on('pageerror', (e) => { throw e })
  await page.goto(`file://${dir}../film.html?cut=${cut}`); await page.evaluate(() => window.ready)
  const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-threads', '1', '-pix_fmt', 'yuv420p', `${dir}part-${cut}-${w}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let f = a; f < b; f++) {
    await page.evaluate((t) => render(t), f / FPS)
    if (!enc.stdin.write(await page.screenshot({ type: 'jpeg', quality: 95 }))) await once(enc.stdin, 'drain')
  }
  enc.stdin.end(); await once(enc, 'close')
}))
await browser?.close()
writeFileSync(`${dir}parts-${cut}.txt`, Array.from({ length: WORKERS }, (_, w) => `file part-${cut}-${w}.mp4`).join('\n'))

const lines = T.flatMap((s) => s.lines.map((l, i) => ({ ...l, f: `${dir}../voice/${s.id}-${i}.flac`, at: s.at + l.start })))
const n = lines.length
ff('-i', `${dir}music-${cut}.wav`, ...lines.flatMap((l) => ['-i', l.f]), '-filter_complex',
  lines.map((l, i) => `[${i + 1}]aresample=48000,adelay=${Math.round(l.at * 1000)}[l${i}]`).join(';') +
  `;${lines.map((_, i) => `[l${i}]`).join('')}amix=${n}:normalize=0,highpass=f=75,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=4200:t=q:w=1.2:g=1.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=160:makeup=2,volume=7dB,alimiter=limit=0.8:level=0,aformat=channel_layouts=stereo,apad=whole_dur=${end},asplit=3[v][k][vo];` +
  // La musique reste 13 à 16 dB sous la voix, et remonte un peu entre les phrases.
  `[0]volume=-13dB,equalizer=f=2600:t=q:w=0.9:g=-4[m];[m][k]sidechaincompress=threshold=0.045:ratio=3:attack=80:release=900,asplit[d][mo];[v][d]amix=2:normalize=0[o]`,
  '-map', '[o]', '-t', String(end), `${dir}brut-${cut}.wav`, '-map', '[vo]', '-t', String(end), `${dir}voix-${cut}.wav`, '-map', '[mo]', '-t', String(end), `${dir}fond-${cut}.wav`)
// Gain fixe puis limiteur : une normalisation dynamique ferait remonter la musique.
const lufs = +spawnSync('ffmpeg', ['-i', `${dir}brut-${cut}.wav`, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/I:\s+(-[\d.]+) LUFS(?![\s\S]*I:\s)/)[1]
ff('-i', `${dir}brut-${cut}.wav`, '-af', `volume=${(-15.5 - lufs).toFixed(2)}dB,alimiter=limit=0.72:attack=3:release=80:level=0,aresample=48000`, `${dir}mix-${cut}.wav`)

const stamp = (t) => new Date(t * 1000).toISOString().slice(11, 23)
const cues = lines.flatMap((l) => {
  const text = l.text.replace('tadribe point fr', 'tadribe.fr'), mid = text.length / 2
  const near = (re) => [...text.matchAll(re)].map((m) => m.index + m[0].length).filter((i) => i > 12 && i < text.length - 12).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]
  const at = text.length > 58 ? (near(/[,:?.] /g) ?? near(/ /g)) : text.length
  const parts = [text.slice(0, at).trim(), text.slice(at).trim()].filter(Boolean); let t = l.at
  return parts.map((p) => { const d = (l.dur * p.length) / text.length, c = `${stamp(t)} --> ${stamp(t + d)}\n${p}`; t += d; return c })
})
writeFileSync(`${out}${name}.vtt`, 'WEBVTT\n\n' + cues.join('\n\n') + '\n')
if (audioOnly) {
  ff('-i', `${out}${name}.mp4`, '-i', `${dir}mix-${cut}.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', `${dir}tmp-${cut}.mp4`)
  copyFileSync(`${dir}tmp-${cut}.mp4`, `${out}${name}.mp4`)
} else ff('-f', 'concat', '-i', `${dir}parts-${cut}.txt`, '-i', `${dir}mix-${cut}.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-g', String(FPS * 4), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-metadata', 'title=Tadribe', `${out}${name}.mp4`)
console.log(name, end.toFixed(1), 's')
