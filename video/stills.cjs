// Affiche du lecteur, et aperçu avec bouton de lecture pour les emails et les réseaux.
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  await p.goto('file://' + __dirname + '/film.html'); await p.evaluate(() => window.ready)
  await p.evaluate(() => { const s = TIMING.find((x) => x.id === 'emargement'); render(s.at + s.lines[1].start + 2.1) })
  const o = __dirname + '/../public/video/'
  await p.screenshot({ path: o + 'tadribe-affiche.jpg', type: 'jpeg', quality: 84 })
  await p.evaluate(() => {
    document.getElementById('dot').remove()
    document.body.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:1030px;top:600px;width:210px;height:210px;transform:translate(-50%,-50%);border-radius:50%;background:#f79a4f;box-shadow:0 24px 60px rgba(0,0,0,.35);display:grid;place-items:center"><svg width="100" height="100" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#182b25" stroke="#182b25" stroke-width="2" stroke-linejoin="round"/></svg></div>')
  })
  await p.screenshot({ path: __dirname + '/build/apercu.png' })
  await b.close()
  require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', __dirname + '/build/apercu.png', '-vf', 'crop=1920:1008:0:40,scale=1200:630:flags=lanczos', '-q:v', '3', o + 'tadribe-apercu.jpg'])
})()
