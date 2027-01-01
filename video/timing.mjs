// Calcule le minutage d'après la durée réelle de chaque phrase (ou une estimation sans voix).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const here = (p) => new URL(p, import.meta.url)
const script = JSON.parse(readFileSync(here('script.json')))
const LEAD = { hook: 0.9, reveal: 0.5, qualiopi: 0.9, cta: 0.7 }, TAIL = { hook: 0.5, qualiopi: 1.0, emargement: 0.9, cta: 3.4 }, GAP = 0.32
export function build(ids) {
  let at = 0
  return ids.map((id) => {
    const s = script.scenes.find((x) => x.id === id)
    let t = LEAD[id] ?? 0.45
    const lines = s.lines.map((text, i) => {
      const f = here(`build/voice/${id}-${i}.wav`)
      const dur = existsSync(f) ? +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f.pathname]) : text.split(/\s+/).length / 2.7 + 0.3
      const line = { text, start: +t.toFixed(3), dur: +dur.toFixed(3) }
      t += dur + GAP
      return line
    })
    const dur = +(t - GAP + (TAIL[id] ?? 0.6)).toFixed(3)
    const scene = { id, at: +at.toFixed(3), dur, lines }
    at += dur
    return scene
  })
}
for (const [name, ids] of [['long', script.scenes.map((s) => s.id)], ['short', script.short]]) {
  const t = build(ids)
  writeFileSync(here(`build/timing-${name}.js`), 'window.TIMING=' + JSON.stringify(t))
  console.log(name, (t.at(-1).at + t.at(-1).dur).toFixed(1) + ' s')
}
