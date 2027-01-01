const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const P = (t, at, d) => clamp((t - at) / d)
const out = (x) => 1 - (1 - x) ** 4
const io = (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2)
const back = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.3 * (x - 1) ** 3 + 1.3 * (x - 1) ** 2)
const mix = (a, b, k) => a + (b - a) * k
const fr = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '\u202f')
const stage = document.getElementById('stage')
const A = window.ART
const words = (s) => s.split(' ').map((w) => `<span class="w">${w} </span>`).join('')
const sk = (...w) => w.map((x) => `<div class="sk" style="width:${x}%"></div>`).join('')
const check = (c = '#fff', s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" stroke-dasharray="1" class="ck" d="M5 12.5 10 17.5 19.5 7"/></svg>`
const mark = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#1f5745"/><path d="M11 20.5h18M20 20.5V31" fill="none" stroke="#faf8f3" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="11.5" r="3.6" fill="#f79a4f"/></svg>`
const box = (x, y, w, h, html, cls = '', id = '') => `<div class="a ${cls}" ${id && `data-k="${id}"`} style="left:${x}px;top:${y}px;${w ? `width:${w}px;` : ''}${h ? `height:${h}px;` : ''}">${html}</div>`

// Entrée d'un élément : position, échelle, rotation et fondu.
function enter(el, t, at, o = {}) {
  const { x = 0, y = 46, s = 0.96, r = 0, d = 0.75, e = out, leave, ly = -40 } = o
  const k = e(P(t, at, d)), q = leave === undefined ? 0 : io(P(t, leave, 0.5))
  el.style.opacity = clamp(P(t, at, d * 0.45) * (1 - q))
  el.style.transform = `translate(${x * (1 - k)}px,${y * (1 - k) + ly * q}px) scale(${mix(s, 1, k)}) rotate(${r * (1 - k)}deg)`
}
const seq = (els, t, at, step, o) => els.forEach((el, i) => enter(el, t, at + i * step, o))
const draw = (path, k) => { path.style.strokeDashoffset = 1 - k; path.style.opacity = k > 0 ? 1 : 0 }
const title = (el, t, at, o = {}) => seq(el._w ??= [...el.querySelectorAll('.w')], t, at, 0.055, { y: 70, s: 1, d: 0.8, ...o })

const DOCS = [
  ['Feuille d’émargement', 'Signature manquante', 250, 150, -9], ['Convention_v3_final', '', 1370, 130, 7], ['Dossier OPCO', 'Sans réponse', 120, 480, 6],
  ['Certificat', 'À refaire', 1500, 470, -8], ['BPF', 'Avant le 31 mai', 330, 760, 10], ['Facture', 'Relance n° 2', 1330, 770, -6],
  ['Questionnaires', '3 réponses sur 12', 640, 60, 4], ['Attestation', '', 1010, 70, -5], ['Programme_2025', 'À jour ?', 60, 250, 12], ['Positionnement', 'Introuvable', 1590, 290, 9],
]
const SIG = { Inès: 'M4 24c8-20 14-20 12-4s6 8 12-2 8 10 14 2 10-8 14 0 12 2 20-6', Awa: 'M4 26 16 6l8 20M10 18h12c8-6 8 8 14 2s6-6 10 0 14 4 26-8', Paul: 'M8 28V8c16-6 18 12 2 12 14 2 16 8 22 0s6 8 12 2 8-16 10-14-8 20 20 12', Léa: 'M8 5v22c6 3 13 0 16-5s8-8 8-2-8 8-4 9 11-9 15-9 3 9 7 8 12-10 26-12' }
const sig = (n, w = 190, sw = 2) => `<svg width="${w}" height="${w * 0.42}" viewBox="0 0 82 34" fill="none" stroke="#1f5745" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path class="sg" pathLength="1" stroke-dasharray="1" d="${SIG[n]}"/></svg>`

const S = {
  hook: {
    html: `${box(660, 400, 600, 600, A.ines.replace('<svg', '<svg style="background:none;overflow:visible;border-radius:0"'), 'ava', 'me')}
      ${DOCS.map(([a, b, x, y, r], i) => `<div class="paper" data-k="doc" style="left:${x}px;top:${y}px" data-r="${r}">${a}${b ? `<small>${b}</small>` : ''}${sk(90, 70, 82)}</div>`).join('')}
      <div class="paper note" data-k="note" style="left:845px;top:215px;transform-origin:50% 0">Audit demain,<br>9 h</div>`,
    tick(t, c, k, D) {
      enter(k.me, t, 0.05, { y: 160, d: 1 })
      const go = D - 0.55
      k.doc.forEach((el, i) => {
        const at = i < 3 ? 1.3 + i * 0.55 : c(1) - 0.3 + (i - 3) * 0.22
        const q = back(P(t, at, 0.7)), suck = io(P(t, go - 0.15 + i * 0.02, 0.55)), cx = 960 - el.offsetLeft - 150, cy = 540 - el.offsetTop - 105
        const wob = Math.sin(t * 1.4 + i * 2) * 5
        el.style.opacity = clamp(P(t, at, 0.25)) * (1 - P(suck, 0.75, 0.25))
        el.style.transform = `translate(${mix(-cx * 0.9 * (1 - q), cx, suck)}px,${mix(-420 * (1 - q) + wob, cy, suck)}px) rotate(${mix(+el.dataset.r * (3 - 2 * q), 90, suck)}deg) scale(${mix(1, 0.05, suck)})`
      })
      const n = back(P(t, c(1) + 1.5, 0.5))
      k.note.style.opacity = P(t, c(1) + 1.5, 0.12) * (1 - P(t, go, 0.3))
      k.note.style.transform = `scale(${mix(1.9, 1, n)}) rotate(${-4 + Math.sin(t * 2.2) * 1.5}deg)`
      k.me.style.opacity *= 1 - P(t, go, 0.35)
      const w = io(P(t, c(1) - 0.1, 0.5)), m = (k._m ??= [...k.me.querySelectorAll('path')].find((x) => x.getAttribute('d').startsWith('M53 70')))
      m.setAttribute('d', `M53 ${70 + 3 * w}c4 ${4 - 7.5 * w} 10 ${4 - 7.5 * w} 14 0`)
    },
    dot: (c, D) => [[0.1, 960, 1180, 0], [D + 0.05, 960, 540, 70, 0.55]], keep: true,
  },
  reveal: {
    html: `${Array.from({ length: 7 }, (_, i) => `<div class="a" data-k="fly" style="left:690px;top:365px;width:80px;height:96px;background:#fff;border:1.5px solid #e5dfd1;border-radius:12px;padding:14px;box-shadow:0 16px 30px -16px rgba(24,43,37,.45)">${sk(95, 70, 85).replaceAll('"sk" style="', '"sk" style="height:7px;margin-bottom:10px;')}</div>`).join('')}${box(640, 320, 180, 180, mark(180), '', 'logo')}${box(850, 322, 800, 0, `<h1 style="font-size:168px">Tadribe</h1>`, '', 'name')}
      <svg class="a" style="left:0;top:690px" width="1920" height="60"><path data-k="wire" pathLength="1" stroke-dasharray="1" d="M170 30H1750" stroke="#1f5745" stroke-width="5" stroke-linecap="round"/></svg>
      ${['Devis', 'Convention', 'Inscription', 'Émargement', 'Évaluation', 'Certificat', 'Facture', 'BPF'].map((n, i) => `<div class="a" data-k="st" style="left:${170 + i * 225.7 - 100}px;top:694px;width:200px;text-align:center"><div style="width:52px;height:52px;margin:0 auto;border-radius:50%;background:#1f5745;display:grid;place-items:center">${check('#fff', 30)}</div><div style="margin-top:20px;font-weight:700;font-size:27px">${n}</div></div>`).join('')}`,
    tick(t, c, k) {
      const up = io(P(t, c(1) - 0.5, 0.9)) * -60
      enter(k.logo, t, 0, { y: 0, s: 0.1, d: 0.7, e: back }); k.logo.style.transform += ` translateY(${up}px)`
      enter(k.name, t, 0.35, { x: -70, y: 0, d: 0.8 }); k.name.style.transform += ` translateY(${up}px)`
      k.fly.forEach((el, i) => { const q = P(t, c(0) + 0.9 + i * 0.3, 0.95), e = q ** 2.2, a = i * 2.4 + 0.6; el.style.opacity = q > 0 && q < 1 ? Math.min(1, q * 5) : 0; el.style.transform = `translate(${Math.cos(a) * 900 * (1 - e)}px,${Math.sin(a) * 430 * (1 - e)}px) rotate(${(1 - e) * 50 * (i % 2 ? 1 : -1)}deg) scale(${mix(1.5, 0.5, e)})`; if (q > 0.9 && q < 1) k.logo.style.transform += ' scale(1.02)' })
      const b = c(1) - 0.1
      draw(k.wire, io(P(t, b, 1.9)))
      k.st.forEach((el, i) => { const at = b + 0.1 + i * 0.235; enter(el, t, at, { y: 24, s: 0.5, d: 0.5, e: back }); draw(el.querySelector('.ck'), out(P(t, at + 0.2, 0.35))) })
    },
    dot: (c) => [[0.3, 730, 372, 32, 0.3], [c(1) + 0.1, 170, 660, 26, 0.6], [c(1) + 2, 1750, 660, 26, 1.8]],
  },
  signature: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Signé à distance')}</h2>`, '', 't')}
      ${box(190, 270, 620, 560, `<div class="row sp"><h3 data-k="doc">Devis</h3><span style="position:relative;width:170px;height:48px"><span class="pill" data-k="wait" style="position:absolute;right:0">Envoyé</span><span class="pill ok" data-k="ok" style="position:absolute;right:0">Signé</span></span></div><div class="mute" style="margin-top:10px">Prendre la parole en public</div><div class="hr"></div>${sk(92, 84, 96, 70).replaceAll('"sk" style="', '"sk" style="margin-top:20px;')}<div class="row sp" style="margin-top:56px;align-items:flex-end"><div><div class="mute">L’organisme</div><div style="height:96px;margin-top:10px">${sig('Paul', 200)}</div></div><div><div class="mute">Le client</div><div style="height:96px;margin-top:10px" data-k="cs">${sig('Awa', 200)}</div></div></div>`, 'card', 'dv')}
      ${box(930, 560, 330, 0, `<div style="height:4px;background:#1f5745;transform-origin:left" data-k="ln"></div><div class="mute" style="text-align:center;margin-top:18px;font-weight:700" data-k="via">avec Docusign</div>`)}
      ${box(1340, 130, 420, 840, `<div style="padding:60px 34px;height:100%;position:relative;text-align:center"><div style="font-weight:700;color:#56645e">Document à signer</div><h3 style="font-size:42px;margin-top:130px">Atelier Nova</h3><div class="mute" style="margin-top:8px">2 400 €</div><div style="margin-top:34px;height:210px;border:3px dashed #cfc7b5;border-radius:24px;display:grid;place-items:center">${sig('Awa', 280, 2.2).replace('class="sg"', 'data-k="psig"')}</div><div class="btn" style="margin-top:34px;font-size:30px" data-k="sign">Signer</div></div>`, 'phone', 'ph')}
      ${box(1010, 320, 720, 430, `<h3>Dossier Atelier Nova</h3><div class="hr"></div>${[['Devis signé', 'PDF'], ['Certificat de signature', 'Preuve']].map(([a, b]) => `<div class="row sp" data-k="file" style="height:130px;border-bottom:1.5px solid #e5dfd1"><div class="row" style="gap:22px"><span style="width:52px;height:52px;border-radius:50%;background:#1f5745;display:grid;place-items:center">${check('#fff', 30)}</span><b style="font-size:32px">${a}</b></div><span class="pill ok">${b}</span></div>`).join('')}`, 'card', 'fo')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.1); enter(k.dv, t, 0.3, { y: 90 })
      const q = t - c(0), name = q < 0.75 ? 'Devis' : q < 1.6 ? 'Convention' : q < 2.5 ? 'Contrat' : 'Devis'
      k.doc.textContent = name
      draw(k.dv.querySelectorAll('.sg')[0], 1)
      enter(k.wait, t, c(0) + 2.9, { y: 0, s: 1.6, d: 0.35, e: back, leave: c(1) + 2.1, ly: 0 })
      const back2 = c(2) - 0.2, ln = io(P(t, c(0) + 3, 0.8)) * (1 - P(t, back2, 0.3))
      k.ln.style.transform = `scaleX(${ln})`; k.via.style.opacity = P(t, c(0) + 3.5, 0.4) * (1 - P(t, back2, 0.3))
      enter(k.ph, t, c(1) - 0.6, { y: 560, s: 1, r: 8, d: 0.9, leave: back2, ly: 700 })
      draw(k.psig, io(P(t, c(1) + 0.35, 1.1)))
      const pr = P(t, c(1) + 1.6, 0.25); k.sign.style.transform = `scale(${1 - 0.07 * Math.sin(pr * 3.14)})`
      draw(k.cs.querySelector('.sg'), io(P(t, c(1) + 1.9, 0.6))); enter(k.ok, t, c(1) + 2.2, { y: 0, s: 1.6, d: 0.35, e: back })
      enter(k.fo, t, c(2) + 0.1, { x: 260, y: 0, r: 4 })
      k.file.forEach((el, i) => { const at = c(2) + [0.9, 2.3][i]; enter(el, t, at, { x: -260, y: 0 }); draw(el.querySelector('.ck'), out(P(t, at + 0.35, 0.3))) })
    },
    dot: (c) => [[0.5, 810, 282, 22, 0.6], [c(0) + 3.1, 930, 562, 22, 0.6], [c(0) + 3.9, 1260, 562, 22, 0.8], [c(1) + 0.3, 1420, 560, 20, 0.6], [c(1) + 1.45, 1690, 545, 20, 1.1], [c(1) + 1.7, 1550, 735, 22, 0.4], [c(2) + 0.3, 1730, 332, 22, 0.8]],
  },
  devis: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Le devis devient convention')}</h2>`, '', 't')}
      ${box(190, 270, 640, 610, `<div class="row sp"><h3>Devis DEV-2027-014</h3><span class="pill ok" data-k="ok">Accepté</span></div><div class="hr"></div>${[['Client', 'Atelier Nova'], ['Formation', 'Prendre la parole en public'], ['Participants', '8 personnes'], ['Durée', '14 heures'], ['Montant', '2 400 €']].map(([a, b]) => `<div class="row sp" style="height:82px"><span class="mute">${a}</span><b data-k="from">${b}</b></div>`).join('')}`, 'card', 'dv')}
      ${box(1090, 270, 640, 610, `<div class="row sp"><h3>Convention CONV-2027-009</h3></div><div class="hr"></div>${[['Client', 'Atelier Nova'], ['Formation', 'Prendre la parole en public'], ['Participants', '8 personnes'], ['Durée', '14 heures'], ['Montant', '2 400 €']].map(([a, b]) => `<div class="row sp" style="height:82px"><span class="mute">${a}</span><b data-k="to" style="background:#fde6cf;border-radius:10px;padding:4px 12px">${b}</b></div>`).join('')}`, 'card', 'cv')}
      ${box(460, 340, 1000, 430, `<div class="row" style="gap:26px"><div style="width:84px;height:84px;border-radius:24px;background:#fde6cf;display:grid;place-items:center;font:700 40px Bricolage;color:#8f3d17">N</div><div><h3 style="font-size:42px">Atelier Nova</h3><span class="mute">Convention collective 1486, bureaux d’études</span></div></div><div class="hr" style="margin:34px 0"></div><div class="row sp"><div><span class="mute" style="font-size:28px">OPCO</span><div class="big" style="font-size:96px;margin-top:6px" data-k="opco">Atlas</div></div><span class="pill ok" style="font-size:28px;padding:14px 28px" data-k="found">Trouvé</span></div>`, 'card', 'op')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      const L = c(1) - 0.5
      title(k.t, t, 0.1, { leave: L })
      enter(k.dv, t, 0.25, { y: 90, leave: L }); k.dv.style.transform += ` translateX(${450 * (1 - io(P(t, c(0) + 1.4, 0.8)))}px)`; enter(k.cv, t, c(0) + 1.6, { x: 260, y: 0, r: 5, leave: L + 0.08 })
      enter(k.ok, t, c(0) + 0.75, { y: 0, s: 1.7, d: 0.35, e: back })
      k.to.forEach((el, i) => { const at = c(0) + 2.1 + i * 0.2, q = io(P(t, at, 0.6)); el.style.opacity = P(t, at, 0.1); el.style.transform = `translate(${-900 * (1 - q)}px,${-Math.sin(q * 3.14) * 50}px)`; el.style.backgroundColor = `rgba(253,230,207,${1 - P(t, at + 0.9, 0.6)})` })
      enter(k.op, t, c(1) - 0.1, { y: 90, s: 0.9 })
      const q = P(t, c(1) + 1.5, 0.9), names = ['Akto', 'Afdas', 'OPCO EP', 'Constructys', 'Opco 2i', 'OPCO Santé']
      k.opco.textContent = q >= 1 ? 'Atlas' : names[Math.floor(q * 11) % 6]; k.opco.style.opacity = q <= 0 ? 0 : q < 1 ? 0.35 : 1
      enter(k.found, t, c(1) + 2.5, { y: 0, s: 1.6, d: 0.4, e: back })
    },
    dot: (c) => [[c(0) + 0.7, 1280, 282, 22, 0.6], [c(0) + 1.4, 1280, 282, 22, 0.1], [c(0) + 2.2, 830, 282, 22, 0.8], [c(0) + 3.3, 1730, 282, 22, 1], [c(1) + 1.4, 700, 690, 22, 0.9], [c(1) + 2.5, 1460, 345, 22, 0.6]],
  },
  emargement: {
    green: true,
    html: `${box(130, 90, 1100, 0, `<h2>${words('L’émargement, au doigt')}</h2>`, '', 't')}
      ${box(130, 260, 900, 680, `<h3 style="font-size:40px">Feuille d’émargement</h3><div class="mute" style="margin-top:6px;color:#56645e">Prendre la parole en public, matin</div><div class="hr"></div>${[['ines', 'Inès'], ['awa', 'Awa'], ['paul', 'Paul'], ['lea', 'Léa']].map(([a, n]) => `<div class="row" data-k="att" style="height:116px;border-bottom:1.5px solid #e5dfd1"><div class="ava" style="width:78px;height:78px">${A[a]}</div><b style="font-size:32px;flex:1">${n}</b>${sig(n)}<span data-k="done" style="width:44px;height:44px;border-radius:50%;background:#1f5745;display:grid;place-items:center">${check('#fff', 26)}</span></div>`).join('')}`, 'card', 'sh')}
      ${box(1240, 300, 470, 470, `<div style="padding:10px">${A.qr}</div>`, 'card', 'qr')}
      ${box(1270, 120, 430, 860, `<div style="padding:60px 34px;height:100%;position:relative;text-align:center"><div style="font-weight:700;color:#56645e">Session du matin</div><h3 style="font-size:46px;margin-top:150px">À vous, Léa</h3><div style="margin-top:34px;height:220px;border:3px dashed #cfc7b5;border-radius:24px;display:grid;place-items:center">${sig('Léa', 290, 2.2).replace('class="sg"', 'data-k="psig"')}</div><div class="btn" style="margin-top:34px;font-size:30px" data-k="sign">Signer</div><div data-k="thx" style="position:absolute;inset:0;background:#dfeae2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px"><div style="width:150px;height:150px;border-radius:50%;background:#1f5745;display:grid;place-items:center">${check('#fff', 90)}</div><h3 style="font-size:44px;line-height:1.15">Émargement<br>enregistré</h3></div></div>`, 'phone', 'ph')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.15); enter(k.sh, t, 0.3, { y: 90 })
      enter(k.qr, t, c(0) + 1.1, { y: 0, s: 0.3, r: -12, e: back, leave: c(1) - 0.3, ly: 0 })
      enter(k.ph, t, c(1) - 0.25, { y: 560, s: 1, r: 8, d: 0.9 })
      const own = c(1) + 0.55, sent = c(2) + 0.35
      k.att.forEach((el, i) => { const at = i < 3 ? c(0) + 1.9 + i * 0.75 : sent + 0.25; draw(el.querySelector('.sg'), io(P(t, at, i < 3 ? 0.8 : 0.5))); const d = k.done[i]; enter(d, t, at + 0.55, { y: 0, s: 0.2, d: 0.4, e: back }); draw(d.querySelector('.ck'), out(P(t, at + 0.65, 0.3))) })
      draw(k.psig, io(P(t, own, 1.3)))
      const pr = P(t, sent - 0.15, 0.25); k.sign.style.transform = `scale(${1 - 0.07 * Math.sin(pr * 3.14)})`
      const th = P(t, sent + 0.05, 0.45); k.thx.style.clipPath = `circle(${out(th) * 120}% at 50% 72%)`; draw(k.thx.querySelector('.ck'), out(P(t, sent + 0.3, 0.4)))
    },
    dot: (c) => [[c(0) + 0.9, 1475, 250, 26, 0.7], [c(1) + 0.4, 1350, 520, 20, 0.8], [c(1) + 1.85, 1625, 510, 20, 1.3], [c(2) + 0.3, 1485, 690, 22, 0.5], [c(2) + 0.9, 995, 885, 18, 0.5]],
  },
  fin: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Saisi une fois, repris partout')}</h2>`, '', 't')}
      ${box(160, 290, 500, 640, `<span class="pill">Certificat de réalisation</span><h3 style="font-size:46px;margin:40px 0 12px">Léa Morel</h3><div class="mute">Prendre la parole en public</div><div class="hr"></div><div class="row sp"><span class="mute">Heures suivies</span><b class="num" data-k="h">14 h</b></div><div class="row sp" style="margin-top:20px"><span class="mute">Présence</span><b>100 %</b></div><div style="margin-top:64px">${sk(90, 78, 84).replaceAll('"sk" style="', '"sk" style="margin-top:16px;')}</div>`, 'card', 'x')}
      ${box(710, 290, 500, 640, `<span class="pill">Facture FAC-2027-031</span><h3 style="font-size:46px;margin:40px 0 12px">Atelier Nova</h3><div class="mute">8 participants, 14 heures</div><div class="hr"></div><div class="row sp"><span class="mute">Total</span><b class="big num" style="font-size:58px" data-k="eur">0 €</b></div><div style="margin-top:54px">${sk(84, 90, 62).replaceAll('"sk" style="', '"sk" style="margin-top:16px;')}</div>`, 'card', 'x')}
      ${box(1260, 290, 500, 640, `<span class="pill">Satisfaction</span><h3 style="font-size:38px;margin:40px 0 26px;line-height:1.15">Le formateur maîtrise son sujet</h3><div class="row" style="gap:12px">${[1, 2, 3, 4, 5].map(() => `<svg data-k="star" width="74" height="74" viewBox="0 0 24 24"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.500l6.500-.9Z" fill="#f79a4f"/></svg>`).join('')}</div><div class="hr" style="margin:40px 0 28px"></div>${['Aux stagiaires', 'Aux entreprises'].map((n) => `<div class="row sp" style="margin-top:22px"><span class="mute">${n}</span><span class="pill ok" data-k="sent">Envoyé</span></div>`).join('')}`, 'card', 'x')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.1); enter(k.x[0], t, c(0) + 1.0, { y: 240, r: -7 }); enter(k.x[1], t, c(0) + 1.7, { y: 240, r: 4 }); enter(k.x[2], t, c(1) - 0.2, { y: 240, r: 7 })
      const sh = 275 * (1 - io(P(t, c(1) - 0.5, 0.8))); k.x[0].style.transform = `translateX(${sh}px) ` + k.x[0].style.transform; k.x[1].style.transform = `translateX(${sh}px) ` + k.x[1].style.transform
      k.h.textContent = Math.round(14 * out(P(t, c(0) + 1.3, 1))) + ' h'; k.eur.textContent = fr(2400 * out(P(t, c(0) + 2.1, 1.3))) + ' €'
      k.star.forEach((el, i) => enter(el, t, c(1) + 0.5 + i * 0.14, { y: 0, s: 0.1, r: -60, d: 0.5, e: back }))
      seq(k.sent, t, c(1) + 1.9, 0.35, { y: 0, x: 50, d: 0.45, e: back })
    },
    dot: (c) => [[c(0) + 1, 935, 300, 22, 0.8], [c(0) + 1.9, 1485, 300, 22, 0.6], [c(1) + 0.3, 1262, 590, 22, 0.7], [c(1) + 2.6, 1758, 300, 22, 0.9]],
  },
  argent: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Chaque euro a son suivi')}</h2>`, '', 't')}
      ${box(130, 280, 1000, 640, `<h3 style="font-size:40px">Financements</h3><div class="hr"></div>${[['CPF', 1500, 1, 'Reçu'], ['OPCO Atlas', 3600, 0.55, 'Reste 1 620 €'], ['France Travail', 2100, 0.28, 'Reste 1 512 €']].map(([n, v, p, s]) => `<div data-k="f" data-v="${v}" data-p="${p}" style="height:158px"><div class="row sp"><b style="font-size:32px">${n}</b><span class="pill ${p === 1 ? 'ok' : ''}">${s}</span></div><div class="bar" style="margin:20px 0 12px"><i></i></div><span class="mute num"><b class="v" style="color:#182b25">0 €</b> accordés</span></div>`).join('')}`, 'card', 'x')}
      ${box(1180, 280, 610, 300, `<h3>Facture en retard</h3><div class="row" style="margin-top:34px;gap:14px">${['Rappel', 'Relance', 'Mise en demeure'].map((n) => `<span class="pill" data-k="r">${n}</span>`).join('')}</div><div class="btn" style="margin-top:36px" data-k="b">Relancer par email</div>`, 'card', 'x')}
      ${box(1180, 620, 610, 300, `<div class="row sp"><h3>Export comptable</h3><span class="pill ok" data-k="eq">Équilibré</span></div><div class="num" style="margin-top:28px;font-size:25px;line-height:1.9">${[['411 Clients', '2 400,00'], ['706 Prestations', '2 400,00'], ['512 Banque', '1 500,00']].map(([a, b]) => `<div class="row sp" data-k="fec"><span class="mute">${a}</span><b>${b}</b></div>`).join('')}</div>`, 'card', 'x')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.1); enter(k.x[0], t, 0.25, { y: 90 }); enter(k.x[1], t, 0.45, { y: 90 }); enter(k.x[2], t, 0.65, { y: 90 })
      k.f.forEach((el, i) => { const q = out(P(t, c(0) + 0.1 + i * 0.5, 1.5)); enter(el, t, c(0) - 0.1 + i * 0.5, { y: 30 }); el.querySelector('i').style.transform = `scaleX(${q * el.dataset.p})`; el.querySelector('.v').textContent = fr(el.dataset.v * q) + ' €' })
      seq(k.r, t, c(1) + 0.1, 0.16, { y: 0, s: 0.5, d: 0.4, e: back }); k.b.style.transform = `scale(${1 - 0.06 * Math.sin(P(t, c(1) + 0.85, 0.3) * 3.14)})`
      seq(k.fec, t, c(1) + 1.3, 0.18, { y: 20 }); enter(k.eq, t, c(1) + 2.1, { y: 0, s: 1.6, d: 0.4, e: back })
    },
    dot: (c) => [[c(0) + 0.3, 1095, 318, 22, 0.6], [c(1) + 0.85, 1690, 510, 22, 0.8], [c(1) + 2, 1788, 625, 22, 0.8]],
  },
  qualiopi: {
    green: true,
    html: `${box(0, 400, 1920, 0, `<h1 style="font-size:210px;text-align:center">Qualiopi</h1>`, '', 'q')}
      ${Array.from({ length: 33 }, (_, i) => `<div class="tile" data-k="ti" style="left:${130 + (i % 11) * 151}px;top:${350 + Math.floor(i / 11) * 151}px;width:135px;height:135px">${i + 1}</div>`).join('')}
      ${box(130, 110, 1100, 0, `<h2><span class="num" data-k="n">0</span> indicateurs suivis</h2><div class="mute" style="font-size:34px;margin-top:16px">Référentiel de novembre 2026</div>`, '', 't')}
      <div class="a row" style="left:130px;top:850px;gap:60px;font-size:32px;font-weight:650" data-k="lg"><span class="row" style="gap:16px"><i style="width:30px;height:30px;border-radius:9px;background:#8fc7a9"></i>Prêt</span><span class="row" style="gap:16px"><i style="width:30px;height:30px;border-radius:9px;background:#f79a4f"></i>À compléter</span></div>
      ${box(1070, 300, 720, 470, `<div class="row" style="gap:24px"><div class="big" style="width:110px;height:110px;border-radius:26px;background:#f79a4f;display:grid;place-items:center;font-size:56px" data-k="num">26</div><div><h3 style="font-size:42px">Handicap</h3><span class="mute" style="color:#56645e">Ce qui manque</span></div></div><div class="hr"></div>${['Référent désigné', 'Un partenaire au moins'].map((n) => `<div class="row" style="height:84px;font-size:32px;font-weight:650"><span data-k="ob" style="width:48px;height:48px;border-radius:50%;border:3px solid #cfc7b5;display:grid;place-items:center">${check('#fff', 28)}</span>${n}</div>`).join('')}<div class="btn" style="margin-top:16px;font-size:28px" data-k="go">Ajouter un partenaire</div>`, 'card', 'w')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      const g = c(1) - 0.35, zo = c(2) + 1.05, fix = c(3) - 0.1
      enter(k.q, t, c(0) - 0.35, { y: 0, s: 0.75, d: 0.9, leave: g - 0.15, ly: -160 }); enter(k.t, t, g, { y: 60 }); enter(k.lg, t, c(2), { y: 30 })
      k.n.textContent = Math.round(33 * out(P(t, g, 1.5)))
      const miss = new Set([14, 19, 25, 27]), z = io(P(t, zo, 0.7))
      k.ti.forEach((el, i) => {
        const at = g + 0.1 + ((i % 11) + Math.floor(i / 11) * 2) * 0.06; enter(el, t, at, { y: 50, s: 0.4, d: 0.55, e: back })
        const f = P(t, c(2) - 0.1 + i * 0.022, 0.25), done = i === 25 && t > fix + 0.55
        const wv = Math.max(0, Math.cos((t - g) * 2.6 - (i % 11) * 0.45 - Math.floor(i / 11) * 0.5)) ** 6
        const on = f > 0.5; el.style.background = !on ? `rgba(255,255,255,${0.1 + 0.16 * wv})` : miss.has(i) && !done ? '#f79a4f' : '#8fc7a9'; el.style.color = on ? '#182b25' : '#e8f2ec'
        el.style.transform += ` scaleY(${Math.abs(1 - 2 * Math.min(f, 1)) || 1})`
        el.style.opacity *= 1 - 0.5 * z * (i % 11 >= 6 && i !== 25 ? 1 : 0)
      })
      enter(k.w, t, zo, { x: -500, y: 120, s: 0.2, d: 0.8 })
      const a = [zo + 0.7, fix + 0.25]; k.ob.forEach((el, i) => { const q = P(t, a[i], 0.25); el.style.background = `rgba(31,87,69,${q})`; el.style.borderColor = q > 0 ? '#1f5745' : '#cfc7b5'; draw(el.querySelector('.ck'), out(P(t, a[i] + 0.1, 0.3))) })
      k.go.style.transform = `scale(${1 - 0.06 * Math.sin(P(t, fix, 0.3) * 3.14)})`; k.num.style.background = t > fix + 0.55 ? '#8fc7a9' : '#f79a4f'
    },
    dot: (c) => [[c(0) + 0.1, 1455, 395, 34, 0.5], [c(1) + 0.2, 1120, 165, 24, 0.8], [c(2) + 1, 618, 655, 22, 0.9], [c(3) - 0.15, 1690, 715, 22, 1.2], [c(3) + 0.6, 1790, 305, 24, 0.5]],
  },
  sceau: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Un document qui se vérifie')}</h2>`, '', 't')}
      ${box(210, 280, 560, 660, `<div class="row sp"><span class="pill">Certificat</span>${mark(56)}</div><h3 style="font-size:44px;margin:44px 0 12px">Léa Morel</h3><div class="mute">Prendre la parole en public</div><div style="margin-top:40px">${sk(94, 82, 88, 60).replaceAll('"sk" style="', '"sk" style="margin-top:18px;')}</div><div class="hr" style="margin-top:50px"></div><div class="mute" style="font-size:22px">Empreinte numérique</div><div data-k="hash" style="font:600 25px/1.5 ui-monospace,monospace;word-break:break-all;color:#1f5745;margin-top:8px"></div><div data-k="scan" style="position:absolute;left:0;right:0;height:130px;background:linear-gradient(transparent,rgba(247,154,79,.4));border-bottom:4px solid #f79a4f"></div>`, 'card', 'd')}
      <svg class="a" style="left:800px;top:560px" width="260" height="90" fill="none" stroke="#1f5745" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path data-k="ar" pathLength="1" stroke-dasharray="1" d="M10 45H230"/><path data-k="ar" pathLength="1" stroke-dasharray="1" d="M200 15l32 30-32 30"/></svg>
      ${box(1090, 380, 620, 440, `<div style="text-align:center"><div data-k="ok" style="width:150px;height:150px;border-radius:50%;background:#1f5745;display:grid;place-items:center;margin:10px auto 34px">${check('#fff', 92)}</div><h3 style="font-size:48px">Document authentique</h3><div class="mute" style="margin-top:16px;font-size:28px">Le fichier n’a pas été modifié</div></div>`, 'card', 'v')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.1); enter(k.d, t, 0.2, { y: 120, r: -4 }); k.d.style.overflow = 'hidden'
      const H = '9f2c7ae1b04d5836c1fe7720a95b3d48e6017bc2', q = P(t, c(1) + 0.1, 1.5); let s = ''
      for (let i = 0; i < 40; i++) s += q <= 0 ? '·' : i < q * 40 ? H[i] : '0123456789abcdef'[(i * 7 + Math.floor(t * 24) * 5) % 16]; k.hash.textContent = s
      const sc = P(t, c(1), 1.6); k.scan.style.top = `${-140 + sc * 800}px`; k.scan.style.opacity = sc > 0 && sc < 1 ? 1 : 0
      k.d.style.transform += ` translateX(${470 * (1 - io(P(t, c(1) + 1.2, 0.8)))}px)`
      const at = c(1) + 2; draw(k.ar[0], io(P(t, at, 0.5))); draw(k.ar[1], out(P(t, at + 0.4, 0.3)))
      enter(k.v, t, at + 0.35, { x: 120, y: 0 }); enter(k.ok, t, at + 0.8, { y: 0, s: 0.1, d: 0.5, e: back }); draw(k.ok.querySelector('.ck'), out(P(t, at + 1, 0.4)))
    },
    dot: (c) => [[c(0) + 0.5, 1240, 290, 24, 0.7], [c(1) + 1.2, 1240, 290, 24, 0.1], [c(1) + 2, 805, 605, 20, 0.6], [c(1) + 2.6, 1400, 345, 24, 0.6]],
  },
  bpf: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Votre BPF, déjà calculé')}</h2>`, '', 't')}
      ${[['Stagiaires', 148, ''], ['Heures suivies', 2316, ''], ['Chiffre d’affaires', 86400, ' €']].map(([n, v, u], i) => box(130 + i * 560, 280, 530, 230, `<div class="mute" style="font-size:30px">${n}</div><div class="big num" style="font-size:92px;margin-top:22px" data-v="${v}" data-u="${u}">0</div>`, 'card', 'n')).join('')}
      ${box(130, 550, 1090, 390, `<h3>Heures par mois</h3><div style="display:flex;align-items:flex-end;gap:22px;height:250px;margin-top:24px">${[38, 62, 80, 55, 92, 74, 30, 12, 84, 100, 88, 46].map((h, i) => `<div style="flex:1;height:${h}%;border-radius:12px 12px 4px 4px;background:${i === 9 ? '#f79a4f' : '#1f5745'};transform-origin:50% 100%" data-k="b"></div>`).join('')}</div>`, 'card', 'x')}
      ${box(1250, 550, 530, 390, `<h3>Déclaration 2026</h3><div style="margin-top:26px">${['Chiffres calculés', 'Relecture', 'Déclaré'].map((n) => `<div class="row" style="height:78px;font-size:30px;font-weight:650"><span data-k="c" style="width:46px;height:46px;border-radius:50%;background:#1f5745;display:grid;place-items:center">${check('#fff', 27)}</span>${n}</div>`).join('')}</div>`, 'card', 'x')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.1); seq(k.n, t, 0.3, 0.16, { y: 90 }); k.n.forEach((el, i) => { const b = el.querySelector('[data-v]'); b.textContent = fr(b.dataset.v * out(P(t, c(0) + 1.4 + i * 0.25, 1.8))) + b.dataset.u })
      seq(k.x, t, 0.7, 0.16, { y: 90 }); k.b.forEach((el, i) => (el.style.transform = `scaleY(${back(P(t, c(0) + 1.6 + i * 0.09, 0.8))})`))
      const at = [c(0) + 3.4, c(1) + 0.3, c(1) + 1.1]; k.c.forEach((el, i) => { enter(el, t, at[i], { y: 0, s: 0.1, d: 0.45, e: back }); draw(el.querySelector('.ck'), out(P(t, at[i] + 0.15, 0.3))) })
    },
    dot: (c) => [[c(0) + 1, 620, 320, 22, 0.7], [c(0) + 2.9, 1218, 555, 22, 0.9], [c(1) + 0.3, 1740, 730, 22, 0.7], [c(1) + 1.1, 1740, 808, 22, 0.4]],
  },
  espaces: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('Chacun son espace')}</h2>`, '', 't')}${box(130, 90, 1660, 0, `<h2>${words('Prêt pour les CFA')}</h2>`, '', 't2')}
      ${[['marc', 'Formateur', 'Ses sessions', 'Son émargement'], ['lea', 'Apprenant', 'Son parcours', 'Ses certificats'], ['paul', 'Entreprise', 'Ses salariés', 'Ses factures']].map(([a, n, x, y], i) => box(130 + i * 560, 290, 530, 600, `<div class="ava" style="width:220px;height:220px;margin:0 auto">${A[a]}</div><h3 style="text-align:center;font-size:46px;margin:28px 0 30px">${n}</h3>${[x, y].map((l) => `<div data-k="l" style="background:#f6f2e9;border-radius:16px;padding:20px 26px;margin-top:16px;font-weight:650;font-size:28px">${l}</div>`).join('')}`, 'card', 'p')).join('')}
      ${box(130, 250, 1660, 700, `<div class="row sp"><div class="row" style="gap:26px"><div class="ava" style="width:110px;height:110px">${A.awa}</div><div><h3 style="font-size:46px">Le parcours d’Awa, apprentie</h3><span class="mute" style="font-size:28px">Une semaine par case</span></div></div><div class="row" style="gap:40px;font-weight:650"><span class="row" style="gap:12px"><i style="width:28px;height:28px;border-radius:8px;background:#1f5745"></i>Centre</span><span class="row" style="gap:12px"><i style="width:28px;height:28px;border-radius:8px;background:#f7b47c"></i>Entreprise</span></div></div><div style="display:grid;grid-template-columns:repeat(18,1fr);gap:12px;margin-top:44px">${Array.from({ length: 54 }, (_, i) => `<div data-k="wk" style="height:72px;border-radius:14px;background:${[0, 1].includes(i % 5) ? '#1f5745' : '#f7b47c'}"></div>`).join('')}</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:48px">${[['Livret', 'Avis de l’apprentie et du tuteur'], ['Visites', 'Prochaine le 10 février'], ['Examens', 'Inscription à faire sous 14 jours']].map(([a, b]) => `<div data-k="m" style="background:#f6f2e9;border-radius:20px;padding:24px 30px"><b style="font-size:32px">${a}</b><div class="mute">${b}</div></div>`).join('')}</div>`, 'card', 'cfa')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      const L = c(1) - 0.4; title(k.t, t, 0.1, { leave: L }); title(k.t2, t, L + 0.3)
      k.p.forEach((el, i) => enter(el, t, c(0) - 0.1 + i * 0.55, { y: 200, r: (i - 1) * 5, leave: L + i * 0.06, ly: -120 })); k.l.forEach((el, i) => enter(el, t, c(0) + 0.35 + Math.floor(i / 2) * 0.55 + (i % 2) * 0.15, { x: -40, y: 0 }))
      enter(k.cfa, t, L + 0.3, { y: 200 }); k.wk.forEach((el, i) => enter(el, t, c(1) + 0.3 + (i % 18) * 0.045 + Math.floor(i / 18) * 0.12, { y: 0, s: 0.1, d: 0.45, e: back })); seq(k.m, t, c(1) + 1.1, 0.5, { y: 40 })
    },
    dot: (c) => [[c(0) + 0.1, 610, 330, 24, 0.7], [c(0) + 0.7, 1170, 330, 24, 0.5], [c(0) + 1.3, 1730, 330, 24, 0.5], [c(1) + 0.3, 1745, 250, 24, 0.7]],
  },
  ia: {
    html: `${box(130, 90, 1660, 0, `<h2>${words('L’IA propose, vous décidez')}</h2>`, '', 't')}
      ${box(130, 290, 980, 620, `<div class="row sp"><h3 style="font-size:40px">Objectifs de la formation</h3><span class="pill" data-k="pr">Proposition</span></div><div class="hr"></div><div data-k="tx" style="font-size:36px;line-height:1.55;height:330px;white-space:pre-line"></div><div class="row"><div class="btn" data-k="ok" style="flex:1;font-size:30px">Retenir</div><div class="btn" style="flex:1;font-size:30px;background:#f1ebdf;color:#182b25">Modifier</div></div>`, 'card', 'x')}
      ${box(1160, 290, 630, 620, `<h3 style="font-size:40px">Veille réglementaire</h3><div class="hr"></div>${[['Légale', 'Décret sur le bilan de compétences'], ['Qualiopi', 'Guide de lecture, version 10'], ['Financement', 'Nouvelles règles de prise en charge']].map(([a, b]) => `<div data-k="v" style="background:#f6f2e9;border-radius:20px;padding:22px 26px;margin-bottom:18px"><span class="pill ok" style="font-size:19px;padding:5px 16px">${a}</span><div style="font-weight:650;margin-top:12px;font-size:27px">${b}</div></div>`).join('')}`, 'card', 'x')}<div class="ex">Données d’exemple</div>`,
    tick(t, c, k) {
      title(k.t, t, 0.1); enter(k.x[0], t, 0.25, { y: 90 }); enter(k.x[1], t, 0.45, { y: 90 }); enter(k.pr, t, c(0) + 0.9, { y: 0, s: 0.5, d: 0.4, e: back })
      const T = 'À l’issue de la formation, le stagiaire saura :\n• structurer une intervention de cinq minutes\n• gérer son trac avant et pendant la prise de parole\n• répondre aux questions difficiles', n = Math.floor(T.length * P(t, c(0) + 0.9, 2.8)); k.tx.textContent = T.slice(0, n) + (n > 0 && n < T.length ? '▍' : '')
      seq(k.v, t, c(0) + 2.6, 0.3, { y: 50 })
      const at = c(1) + 0.7; k.ok.style.transform = `scale(${1 - 0.06 * Math.sin(P(t, at, 0.3) * 3.14)})`; const y = t > at + 0.15; k.ok.textContent = y ? 'Retenu par vous' : 'Retenir'; k.pr.textContent = y ? 'Validé' : 'Proposition'; k.pr.className = y ? 'pill ok' : 'pill'
    },
    dot: (c) => [[c(0) + 0.8, 1110, 300, 22, 0.7], [c(1) + 0.7, 575, 830, 22, 1]],
  },
  cta: {
    green: true,
    html: `${box(0, 120, 1920, 0, `<h1 style="text-align:center;font-size:124px"><span data-k="a">${words('Vous formez.')}</span><br><span data-k="b">${words('Tadribe tient les papiers')}<br>${words('en ordre.')}</span></h1>`, '', '')}
      ${box(460, 560, 1000, 110, `<div style="display:flex;justify-content:center;gap:24px"><span class="pill" style="font-size:36px;padding:22px 44px;background:#f79a4f;color:#182b25">Un mois d’essai gratuit</span><span class="pill" style="font-size:36px;padding:22px 44px;background:rgba(255,255,255,.13);color:#fff">Sans carte bancaire</span></div>`, '', 'o')}
      ${box(560, 700, 800, 362, A.group.replace('<svg', '<svg style="width:100%;height:100%"'), '', 'g')}
      <div class="a" data-k="end" style="inset:0;background:#faf8f3;color:#182b25"><div class="a" style="left:0;right:0;top:330px;display:flex;justify-content:center">${mark(190)}</div><div class="a big" style="left:0;right:0;top:570px;text-align:center;font-size:150px">tadribe.fr</div><div class="a mute" style="left:0;right:0;top:770px;text-align:center;font-size:40px">Un mois d’essai gratuit, sans carte bancaire</div></div>`,
    tick(t, c, k) {
      title(k.a, t, c(0) - 0.1); title(k.b, t, c(0) + 1.0); enter(k.o, t, c(1) + 0.2, { y: 60 }); enter(k.g, t, c(0) + 0.6, { y: 420, s: 1, d: 1.1 })
      const q = io(P(t, c(2) - 0.35, 0.8)); k.end.style.clipPath = `circle(${q * 1200}px at 960px 425px)`
    },
    dot: (c) => [[c(0) + 0.3, 1390, 210, 30, 0.6], [c(1) + 0.3, 490, 560, 26, 0.9], [c(2) + 0.1, 960, 385, 34, 0.6]], keep: true,
  },
}

const scenes = TIMING.map((m) => {
  const s = S[m.id], el = document.createElement('div')
  el.className = 'scene' + (s.green ? ' g' : ''); el.innerHTML = `<div class="in">${s.html}</div>`; stage.append(el)
  const k = {}
  el.querySelectorAll('[data-k]').forEach((n) => { const id = n.dataset.k; k[id] = k[id] ? [].concat(k[id], n) : n })
  const c = (i) => m.lines[i].start
  return { ...m, ...s, el, k, c, in: el.firstChild }
})
const wipes = scenes.map((s) => { const w = document.createElement('div'); w.className = 'wipe'; w.style.background = s.green ? '#1f5745' : '#faf8f3'; stage.insertBefore(w, stage.firstChild); return w })
wipes.forEach((w) => stage.insertBefore(w, scenes[0].el)) // ordre croissant, sous les scènes
const dot = document.createElement('div'); dot.id = 'dot'; stage.append(dot)
const keys = scenes.flatMap((s) => s.dot(s.c, s.dur).map(([t, x, y, r, d = 0.5]) => ({ t: s.at + t, x, y, r, d }))).sort((a, b) => a.t - b.t)
const dotAt = (t) => {
  let i = keys.findIndex((k) => k.t > t); if (i < 0) return keys.at(-1); if (i === 0) return keys[0]
  const a = keys[i - 1], b = keys[i], d = Math.min(b.d, b.t - a.t), q = io(P(t, b.t - d, d)), h = Math.min(120, Math.hypot(b.x - a.x, b.y - a.y) * 0.16)
  return { x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) - Math.sin(q * Math.PI) * h, r: mix(a.r, b.r, q) }
}
window.DURATION = scenes.at(-1).at + scenes.at(-1).dur
window.render = (T) => {
  const p = dotAt(T)
  scenes.forEach((s, i) => {
    const t = T - s.at, on = t > -0.001 && t < s.dur + 0.3
    s.el.style.display = on ? 'block' : 'none'
    const prev = scenes[i - 1], w = wipes[i], flip = prev && !!prev.green !== !!s.green
    const q = flip ? io(P(t, -0.3, 0.75)) : t >= 0 ? 1 : 0, o = dotAt(s.at - 0.3)
    w.style.cssText += `;left:${flip ? o.x : 960}px;top:${flip ? o.y : 540}px;width:${q * 4400}px;height:${q * 4400}px;display:${q > 0 && t < s.dur + 2 ? 'block' : 'none'}`
    if (!on) return
    s.tick(t, s.c, s.k, s.dur)
    const e = s.keep ? 0 : io(P(t, s.dur - 0.3, 0.45)), drift = 1 + 0.018 * (t / s.dur)
    s.in.style.transform = `translateY(${-70 * e}px) scale(${drift * (1 - 0.04 * e)})`; s.in.style.opacity = 1 - e
  })
  const beat = 1 + 0.05 * Math.sin(T * 4); dot.style.width = dot.style.height = p.r * 2 * beat + 'px'; dot.style.transform = `translate(${p.x - p.r * beat}px,${p.y - p.r * beat}px)`
}
window.ready = document.fonts.load('600 40px Bricolage').then(() => document.fonts.load('600 40px Figtree')).then(() => document.fonts.ready).then(() => render(0))
