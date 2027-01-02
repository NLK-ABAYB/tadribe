// node render.mjs long|short|site|site-court [images/s] : images, voix, musique, sous-titres, puis MP4.
import { createRequire } from 'node:module'
import { spawn, spawnSync, execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { once } from 'node:events'
const { chromium } = createRequire(import.meta.url)('playwright')
const cut = process.argv[2] ?? 'long', FPS = +(process.argv[3] ?? 30), WORKERS = +(process.env.WORKERS ?? 4)
const dir = new URL('build/', import.meta.url).pathname
const T = JSON.parse(readFileSync(`${dir}timing-${cut}.js`, 'utf8').split('=')[1])
const end = T.at(-1).at + T.at(-1).dur, frames = Math.round(end * FPS), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a])
const site = cut.startsWith('site'), name = { site: 'tadribe', 'site-court': 'tadribe-court', long: 'tadribe-complet', short: 'tadribe-complet-court' }[cut]
const out = new URL(site ? '../public/video/' : 'build/', import.meta.url).pathname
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
// Les phrases sont placées ici, et non par `adelay` + `amix` de ffmpeg, qui ajoutaient un bruit au début de la bande.
const SR = 48000, wav = (x) => { const h = Buffer.alloc(44), d = x.length * 2, o = Buffer.alloc(d); x.forEach((v, i) => o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2)); h.write('RIFF'); h.writeUInt32LE(36 + d, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d, 40); return Buffer.concat([h, o]) }
const pcm = (...a) => { const b = execFileSync('ffmpeg', ['-v', 'error', ...a, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 28 }); return Float32Array.from({ length: b.length >> 1 }, (_, i) => b.readInt16LE(i * 2) / 32768) }
const track = new Float32Array(Math.ceil(end * SR))
for (const l of lines) pcm('-i', l.f).forEach((v, i) => { track[Math.round(l.at * SR) + i] += v })
writeFileSync(`${dir}phrases-${cut}.wav`, wav(track))
ff('-i', `${dir}music-${cut}.wav`, '-i', `${dir}phrases-${cut}.wav`, '-filter_complex',
  `[1]highpass=f=75,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=4200:t=q:w=1.2:g=1.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=160:makeup=2,volume=7dB,alimiter=limit=0.8:level=0,aformat=channel_layouts=stereo,asplit=3[v][k][vo];` +
  // La musique reste 13 à 16 dB sous la voix, et remonte un peu entre les phrases.
  `[0]volume=-13dB,equalizer=f=2600:t=q:w=0.9:g=-4[m];[m][k]sidechaincompress=threshold=0.045:ratio=3:attack=80:release=900,asplit[d][mo];[v][d]amix=2:normalize=0[o]`,
  '-map', '[o]', '-t', String(end), `${dir}brut-${cut}.wav`, '-map', '[vo]', '-t', String(end), `${dir}voix-${cut}.wav`, '-map', '[mo]', '-t', String(end), `${dir}fond-${cut}.wav`)
// La bande voix doit être muette entre les phrases.
const voice = pcm('-i', `${dir}voix-${cut}.wav`); let from = 0
for (const l of [...lines, { at: end, dur: 0, text: 'la fin' }]) {
  const gap = voice.subarray(Math.round((from + 0.15) * SR), Math.round((l.at - 0.05) * SR))
  const level = 20 * Math.log10(Math.sqrt(gap.reduce((q, v) => q + v * v, 0) / (gap.length || 1)) + 1e-9)
  if (level > -50) throw new Error(`Bruit dans la bande voix avant « ${l.text} » : ${level.toFixed(0)} dB`)
  from = l.at + l.dur
}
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
