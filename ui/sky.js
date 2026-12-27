/* sky.js: the front page. Sixty sounds as stars, dark on the left, light on the right, struck below, standing above.
   Your five parts are a constellation: drag one of its stars to another and the part changes its sound while you listen. */
const ATLAS = { pos: /*POS*/[], hov: -1, drag: false, sand: [], stat: null, key: '', undo: [], lastL: 0, m: null };
const FAM = { PAD: ['Warm', 'Cálidos'], CHOIR: ['Voices', 'Voces'], GLASS: ['Glass', 'Vidrio'], BELL: ['Struck', 'Golpeados'], METAL: ['Metal', 'Metal'], CLOUD: ['Clouds', 'Nubes'], BASS: ['Ground', 'Suelo'], LEAD: ['Alone', 'Solos'] };
const TUNE_ES = ['los doce de siempre', 'acordes que se quedan quietos', 'séptimas dulces y raras', 'cinco pasos anchos, muy lejos', 'nadie lo afinó en años', 'cada nota un poco perdida', 'octavas que se acercan'];
const HEAD = {"PAD": [0.358, 0.063], "CHOIR": [0.568, 0.063], "GLASS": [0.757, 0.063], "BELL": [0.69, 0.547], "METAL": [0.125, 0.072], "CLOUD": [0.896, 0.312], "BASS": [0.093, 0.529], "LEAD": [0.372, 0.568]};
const PART = ['Drums', 'Bass', 'Pad', 'Voice', 'Bells', 'Lead', 'Air'], PARTE = ['Batería', 'Bajo', 'Colchón', 'Voz', 'Campanas', 'Melodía', 'Aire'], ORDER = [2, 3, 4, 5, 1, 0, 6];
const F2 = (a, b) => (es() ? b : a), partName = i => (es() ? PARTE : PART)[i];
const css = v => getComputedStyle(document.body).getPropertyValue(v).trim();
const starOf = i => (PJ && Bridge.presets.length ? Bridge.presets.findIndex(p => p.n === PJ.patches[i].n) : -1);
async function snap() { const r = await Bridge.getProject(); ATLAS.undo.push(r.bytes); if (ATLAS.undo.length > 20) ATLAS.undo.shift(); }
async function skyUndo() { const b = ATLAS.undo.pop(); if (!b) { toast(F2('Nothing to undo', 'No hay nada que deshacer')); return; } Bridge.setProject(b); setTimeout(refreshProject, 90); }
function assign(part, idx, hear) {
  if (idx < 0 || part < 1 || part > 5 || starOf(part) === idx) { if (hear && !TR.playing) listen1(part); return; }
  Bridge.cmd(CMD.PRESET, part, idx); PJ.patches[part].n = Bridge.presets[idx].n; PJ.patches[part].cat = Bridge.presets[idx].cat; skyNames(); if (hear) listen1(part);
}
function listen1(part) {   // one short phrase of this sound; while the music plays you hear it in the music
  const now = performance.now(); if (TR.playing && !SC().mutes[part]) return; if (now - ATLAS.lastL < 130) return; ATLAS.lastL = now;
  const off = ATLAS.off; if (off) off.forEach(m => Bridge.cmd(CMD.NOTE, ATLAS.offP, m, 0)); const ds = part === 2 || part === 3 ? [0, 4] : [0], ms = ds.map(d => degToMidi(part, d, SC().tracks[part].oct)); ATLAS.off = ms; ATLAS.offP = part; ms.forEach(m => Bridge.cmd(CMD.NOTE, part, m, 92));
  clearTimeout(ATLAS.offT); ATLAS.offT = setTimeout(() => { ms.forEach(m => Bridge.cmd(CMD.NOTE, part, m, 0)); ATLAS.off = null; }, 1500);
}
function skyStart() {
  const F = h('div', { id: 'front' }, h('div', { id: 'fmoods' }), h('div', { id: 'fmap' }, h('canvas', { id: 'fsky', 'aria-label': 'map of sounds' })), h('aside', { id: 'fside' }), h('section', { id: 'flow' })); $('header').after(F);
  const last = $('header .tp:last-of-type'), st = h('button', { id: 'studioBtn' }), tu = h('select', { id: 'tuneSel', title: 'Tuning' }); TUNINGS.forEach((t, i) => tu.append(h('option', { value: i, title: t.d }, t.n.charAt(0) + t.n.slice(1).toLowerCase()))); $('#scaleSel').after(tu); tu.onchange = () => { setPStep(P.P_TUNING, +tu.value); toast(es() ? TUNE_ES[tu.value] : TUNINGS[tu.value].d); };
  last.prepend(st); st.onclick = () => skyMode(!document.body.classList.contains('front')); 
  skyMode(LS.get('andromeda.front') !== '0');
 
  const c = $('#fsky'), at = e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, bd = 1e9; ATLAS.pos.forEach((p, i) => { const d = Math.hypot(p[0] * r.width - x, p[1] * r.height - y); if (d < bd) { bd = d; b = i; } }); return bd < (e.pointerType === 'touch' ? 44 : 34) || ATLAS.drag ? b : -1; };
  c.addEventListener('pointerdown', async e => { const i = at(e); if (i < 0 || !PJ) return; c.setPointerCapture(e.pointerId); const own = [1, 2, 3, 4, 5].filter(k => starOf(k) === i); if (own.length) { const k = own.includes(UI.sel) ? UI.sel : own[0]; if (k !== UI.sel) selPart(k); else listen1(k); } else { if (UI.sel < 1 || UI.sel > 5) selPart(2); snap(); assign(UI.sel, i, true); } ATLAS.drag = true; UI.dragging = true; ATLAS.moved = false; });
  c.addEventListener('pointermove', e => { const i = at(e); ATLAS.hov = i; if (ATLAS.drag && i >= 0 && i !== starOf(UI.sel)) { if (!ATLAS.moved) { ATLAS.moved = true; snap(); } assign(UI.sel, i, true); } });
  const up = () => { if (!ATLAS.drag) return; ATLAS.drag = false; UI.dragging = false; setTimeout(refreshProject, 60); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => (ATLAS.hov = -1));
  for (let i = 0; i < 1500; i++) ATLAS.sand.push([Math.random(), Math.random()]);
  requestAnimationFrame(skyFrame);
}
function skyMode(on) { document.body.classList.toggle('front', on); LS.set('andromeda.front', on ? '1' : '0'); skyLang(); if (PJ) uiAll(); }
function skyLang() { const s = $('#studioBtn'); if (!s) return; const f = document.body.classList.contains('front'); s.textContent = f ? F2('All controls', 'Todos los controles') : F2('Back to the sky', 'Volver al cielo');  ATLAS.key = ''; }
function selPart(i) { UI.sel = i; UI.step = -1; setPStep(P.P_TRACK, i); uiSky(); listen1(i); }
function skyNames() { $$('#flow .ln').forEach(l => { const i = +l.dataset.p, e = l.querySelector('em'); if (e) e.textContent = PJ.patches[i].n; }); const h2 = $('#fside h2'); if (h2 && UI.sel > 0 && UI.sel < 6) h2.textContent = PJ.patches[UI.sel].n; }
/* ---- everything that is not the map */
function uiSky() {
  if (!PJ || !$('#front') || !document.body.classList.contains('front')) return;
  $('#tuneSel').value = pstep(P.P_TUNING); $('#autoBtn').title = F2('The music keeps varying what you wrote', 'La música sigue variando lo que escribiste'); $('#recBtn').style.display = Bridge.kind === 'web' ? '' : 'none';
  const M = $('#fmoods'); M.innerHTML = '';
  MOODS.forEach((m, i) => { const b = h('button', { class: 'm' + (PJ.mood === i ? ' on' : ''), title: es() ? MOOD_ES[m.id] : m.d }, m.n.charAt(0) + m.n.slice(1).toLowerCase()); b.onclick = async () => { await snap(); PJ.mood = i; Bridge.cmd(CMD.ALIGN, i, ATLAS.keep ? 1 : 0, 0); toast(es() ? MOOD_ES[m.id] : m.d); if (!TR.playing) Bridge.cmd(CMD.PLAY); }; M.append(b); });
  const plain = (t, f, on, ti) => { const b = h('button', { class: on ? 'on' : '', title: ti || '' }, t); b.onclick = f; return b; };
  M.append(h('span', { class: 'sp' }), plain(F2('Keep my sounds', 'Conservar mis sonidos'), () => { ATLAS.keep = !ATLAS.keep; uiSky(); }, ATLAS.keep, F2('Moods then only change the notes', 'Los estados solo cambian las notas')), plain(F2('Undo', 'Deshacer'), skyUndo));
  const S = $('#fside'), i = UI.sel; S.innerHTML = ''; const K = (f, l, o) => patchKnob(i, f, l, o), pk = (id, l) => pknob(id, l, { k: 'f' + i, fmt: pct });
  S.append(h('h4', {}, partName(i) || ''), h('h2', {}, i === 0 ? KITS[PJ.kit].n.charAt(0) + KITS[PJ.kit].n.slice(1).toLowerCase() : i === 6 ? TEXTURES[PJ.texType].n.charAt(0) + TEXTURES[PJ.texType].n.slice(1).toLowerCase() : PJ.patches[i].n));
  if (i > 0 && i < 6) S.append(h('div', { class: 'kn' }, K('cut', F2('Light', 'Luz')), K('a', F2('Swell', 'Entrada'), { fmt: msF }), K('r', F2('Linger', 'Cola'), { fmt: msF }), K('warble', F2('Drift', 'Deriva'))));
  if (i === 6) S.append(h('div', { class: 'kn' }, knob('ftl', F2('Level', 'Nivel'), () => PJ.texLvl / 127, v => { PJ.texLvl = Math.round(v * 127); Bridge.cmd(CMD.TEX_LVL, PJ.texLvl); }), knob('ftt', F2('Light', 'Luz'), () => PJ.texTone / 127, v => { PJ.texTone = Math.round(v * 127); Bridge.cmd(CMD.TEX_TONE, PJ.texTone); }), knob('ftm', F2('Motion', 'Movimiento'), () => PJ.texMotion / 127, v => { PJ.texMotion = Math.round(v * 127); Bridge.cmd(CMD.TEX_MOTION, PJ.texMotion); })));
  S.append(h('div', { class: 'kn' }, pk(P.P_VOL1 + i, F2('Volume', 'Volumen')), pk(P.P_ECH1 + i, F2('Tape', 'Cinta')), pk(P.P_REV1 + i, F2('Space', 'Espacio'))));
  if (i > 0 && i < 6) S.append(h('div', { class: 'rw' }, plain(F2('Hear it', 'Escuchar'), () => { ATLAS.lastL = 0; const p = TR.playing; TR.playing = false; listen1(i); TR.playing = p; }), plain(F2('A star nearby', 'Una estrella cercana'), async () => { await snap(); const me = starOf(i), p = ATLAS.pos[me] || [.5, .5]; const n = ATLAS.pos.map((q, k) => [k, Math.hypot((q[0] - p[0]) * 1.45, q[1] - p[1])]).filter(x => x[0] !== me).sort((a, b) => a[1] - b[1]).slice(0, 6); assign(i, n[Math.floor(Math.random() * n.length)][0], true); setTimeout(refreshProject, 80); })));
  S.append(h('h4', { style: 'margin-top:12px' }, F2('The whole sky', 'Todo el cielo')), h('div', { class: 'kn' }, pk(P.P_BLOOM, F2('Bloom', 'Expansión')), pk(P.P_HAZE, F2('Haze', 'Bruma')), pk(P.P_DRIFT, F2('Drift', 'Deriva')), pk(P.P_COS_SIZE, F2('Size', 'Tamaño'))));
  const hold = (t, id) => { const b = h('button', {}, t), u = () => { if (b.dataset.d) { delete b.dataset.d; b.classList.remove('on'); Bridge.cmd(CMD.PERF, id, 0); } }; b.onpointerdown = () => { b.dataset.d = 1; b.classList.add('on'); Bridge.cmd(CMD.PERF, id, 1); }; b.onpointerup = b.onpointerleave = u; return b; };
  S.append(h('div', { class: 'rw' }, plain(F2('Freeze', 'Congelar'), () => { Bridge.cmd(CMD.PERF, PERF.FREEZE, 1); setTimeout(refreshProject, 80); }, TELE[37] > .5), hold(F2('Stop the tape', 'Frenar la cinta'), PERF.STOP)));
  uiLanes(); applyLang(); skyLang();
}
function uiLanes() {
  const L = $('#flow'); L.innerHTML = '';
  ORDER.forEach(i => { const t = TRACKS[i], tr = SC().tracks[i], mu = SC().mutes[i], row = h('div', { class: 'ln' + (UI.sel === i ? ' sel' : '') + (mu ? ' mu' : '') }); row.dataset.p = i;
    const nm = h('div', { class: 'nm' }, h('span', {}, partName(i))); nm.onclick = () => { if (UI.sel !== i) selPart(i); };
    if (i === 0) nm.append(sel(KITS.map(k => k.n.charAt(0) + k.n.slice(1).toLowerCase()), PJ.kit, v => { PJ.kit = +v; Bridge.cmd(CMD.KIT, PJ.kit); })); else if (i === 6) nm.append(sel(TEXTURES.map(k => k.n.charAt(0) + k.n.slice(1).toLowerCase()), PJ.texType, v => { PJ.texType = +v; Bridge.cmd(CMD.TEX_TYPE, PJ.texType); })); else nm.append(h('em', {}, PJ.patches[i].n));
    const st = h('div', { class: 'st' }); for (let q = 0; q < tr.len; q++) st.append(i === 0 ? drumCell(tr, q) : noteCell(i, tr, q));
    if (t.kind === 'synth') tails(st, tr);
    const a = h('div', { class: 'ac' }), B = (x, f, on, ti) => { const b = h('button', { class: on ? 'on' : '', title: ti }, x); b.onclick = f; a.append(b); };
    B(mu ? F2('Silent', 'Callada') : F2('Mute', 'Callar'), () => { SC().mutes[i] = mu ? 0 : 1; Bridge.cmd(CMD.MUTE, PJ.cur, i, SC().mutes[i]); uiLanes(); }, mu, F2('fades out', 'se va con fundido')); B(F2('New', 'Nueva'), async () => { await snap(); Bridge.cmd(CMD.GEN_TRACK, i); setTimeout(refreshProject, 60); }, 0, F2('another line for this part', 'otra línea para esta parte'));
    row.append(nm, st, a); L.append(row); });
  const B = h('div', { id: 'fbot' }), bt = (x, f, c, ti) => { const b = h('button', { class: c || '', title: ti || '' }, x); b.onclick = f; B.append(b); return b; };
  B.append(h('span', { class: 'lb', style: 'padding-left:0' }, F2('Scenes', 'Escenas'))); 'ABCDEFGH'.split('').forEach((x, n) => bt(x, () => { Bridge.cmd(TR.playing ? CMD.QUEUE_SCENE : CMD.SET_SCENE_NOW, n); if (!TR.playing) { PJ.cur = n; uiSky(); } }, 'sc' + (n === PJ.cur ? ' on' : TR.queued === n ? ' q' : PJ.scenes[n].used ? '' : ' em')));
  bt(F2('Copy to next', 'Copiar a la siguiente'), async () => { await snap(); const to = (PJ.cur + 1) % 8; Bridge.cmd(CMD.COPY_SCENE, PJ.cur, to); toast('ABCDEFGH'[PJ.cur] + ' → ' + 'ABCDEFGH'[to]); setTimeout(refreshProject, 60); }); bt(F2('Play as a song', 'Tocar como canción'), () => { PJ.songOn = PJ.songOn ? 0 : 1; Bridge.cmd(CMD.SONG_ON, PJ.songOn); uiLanes(); }, PJ.songOn ? 'on' : '');
  B.append(h('span', { class: 'lb' }, F2('Chords', 'Acordes'))); const sc = SC(); sc.prog.forEach((d, k) => { const s = sel([-3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(v => ({ v, n: chordName(v).root + ' ' + chordName(v).r })), d, v => { sc.prog[k] = +v; Bridge.cmd(CMD.PROG, PJ.cur, k, +v); }); s.dataset.ch = k; B.append(s); });
  B.append(h('span', { class: 'lb' }, F2('each for', 'cada uno'))); B.append(sel([1, 2, 4, 8].map(v => ({ v, n: v + F2(v > 1 ? ' bars' : ' bar', v > 1 ? ' compases' : ' compás') })), sc.cb, v => { sc.cb = +v; Bridge.cmd(CMD.CB, PJ.cur, +v); }));
  B.append(h('span', { class: 'sp' }));
  if (Bridge.kind === 'web') bt(F2('Save as MIDI', 'Guardar como MIDI'), () => exportMidi(false), '', F2('this scene as one clip, one channel', 'esta escena en un solo clip, un canal'));
  else { const dg = (t, f, ti) => { const b = dragBtn(t, f); b.className = 'drg'; b.title = ti; B.append(b); };
    dg(F2('Drag the scene as MIDI', 'Arrastra la escena en MIDI'), () => Bridge._call('dragFile', [midiName(false), b64u8(midiBytes(false))]), F2('hold and drop it on a track', 'mantén y suéltala en una pista'));
    dg(F2('as audio', 'en audio'), () => Bridge._call('dragWav', []), F2('four bars, WAV 24 bit', 'cuatro compases, WAV 24 bits'));
    if (PJ.songLen) dg(F2('the song', 'la canción'), () => Bridge._call('dragFile', [midiName(true), b64u8(midiBytes(true))]), F2('the whole song as MIDI', 'la canción completa en MIDI')); }
  L.append(B);
}
const DLO = -5, DHI = 16, dy = d => clamp((d - DLO) / (DHI - DLO), 0, 1) * 78 + 10;
function noteCell(i, tr, q) {
  const c = h('div', { class: 'cl' + (q % 4 === 0 ? ' bt' : ''), tabindex: 0 }), s = tr.steps[q], synth = TRACKS[i].kind === 'synth'; c.dataset.q = q; const draw = () => { c.innerHTML = ''; if (s.on) { const b = h('i'); b.style.bottom = (synth ? dy(s.deg) : 45) + '%'; b.style.opacity = .45 + .55 * (s.prob ?? 127) / 127; c.append(b); } c.title = s.on && synth ? noteName(degToMidi(i, s.deg, tr.oct)) : F2('Click: a note. Drag up or down: its pitch', 'Clic: una nota. Arrastra arriba o abajo: su altura'); }; draw(); let d0 = null;
  const put = () => { s.vel = s.vel || 96; s.prob = s.prob || 127; s.gate4 = s.gate4 || 4; sendStep(i, q); draw(); };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); if (UI.sel !== i) { UI.sel = i; setPStep(P.P_TRACK, i); $$('#flow .ln').forEach(l => l.classList.toggle('sel', +l.dataset.p === i)); } d0 = { y: e.clientY, deg: s.deg, was: s.on, mv: false }; UI.dragging = true; if (!s.on) { if (synth) { const r = c.getBoundingClientRect(); s.deg = d0.deg = Math.round(DLO + (1 - (e.clientY - r.top) / r.height) * (DHI - DLO)); } s.on = 1; put(); if (synth && !TR.playing) previewNote(i, s.deg); } e.preventDefault(); };
  c.onpointermove = e => { if (!d0 || !synth) return; const n = clamp(d0.deg + Math.round((d0.y - e.clientY) / 9), DLO, DHI); if (Math.abs(d0.y - e.clientY) > 5) d0.mv = true; if (d0.mv && n !== s.deg) { s.deg = n; put(); if (!TR.playing) previewNote(i, n); } };
  c.onpointerup = c.onpointercancel = () => { if (!d0) return; if (d0.was && !d0.mv) { s.on = 0; put(); } d0 = null; UI.dragging = false; tails(c.parentNode, tr); };
  c.onkeydown = e => { if (e.key === 'Enter') { s.on = s.on ? 0 : 1; put(); e.stopPropagation(); } if (synth && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { s.on = 1; s.deg = clamp(s.deg + (e.key === 'ArrowUp' ? 1 : -1), DLO, DHI); put(); e.preventDefault(); } };
  return c;
}
function tails(st, tr) { if (!st) return; st.querySelectorAll('i.t').forEach(x => x.remove()); const cs = [...st.children]; for (let q = 0; q < tr.len; q++) { const s = tr.steps[q]; if (!s.on) continue; const n = Math.ceil(s.gate4 / 4); for (let k = 1; k < n && q + k < tr.len && !tr.steps[q + k].on; k++) { const b = h('i', { class: 't' }); b.style.bottom = dy(s.deg) + '%'; cs[q + k].append(b); } } }
function drumCell(tr, q) { const c = h('div', { class: 'cl dr' }); c.dataset.q = q; for (let l = 3; l >= 0; l--) { const s = tr.lanes[l].steps[q], u = h('u', { class: s.on ? 'on' : '', title: DRUM_VOICES[tr.lanes[l].v].toLowerCase() }); u.onclick = () => { s.on = s.on ? 0 : 1; s.vel = s.vel || 90; s.prob = s.prob || 127; u.className = s.on ? 'on' : ''; Bridge.cmd(CMD.DSTEP, PJ.cur, l, q, s.on, s.vel, s.prob, s.rat || 1); }; c.append(u); } return c; }
/* ---- the map */
const CH = [[1, 3], [2, 5], [3, 4], [2, 7], [3, 7], [4, 5], [1, 6]];
function skyStatic(W, H, d) {
  const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d'), k = css('--k'), ln = css('--ln'); g.strokeStyle = ln; g.lineWidth = d * .8; g.globalAlpha = .75;
  const cx = W * .5, cy = -H * 1.15; for (let r = 1; r < 9; r++) { g.beginPath(); g.arc(cx, cy, H * (1.15 + r * .16), 0, 7); g.stroke(); } for (let a = -9; a <= 9; a++) { const t = Math.PI / 2 + a * .105; g.beginPath(); g.moveTo(cx + Math.cos(t) * H * 1.1, cy + Math.sin(t) * H * 1.1); g.lineTo(cx + Math.cos(t) * H * 3.2, cy + Math.sin(t) * H * 3.2); g.stroke(); }
  g.globalAlpha = 1; const m = 7 * d; g.clearRect(0, 0, W, m); g.clearRect(0, H - m, W, m); g.clearRect(0, 0, m, H); g.clearRect(W - m, 0, m, H); g.strokeStyle = k; g.lineWidth = d; g.strokeRect(m, m, W - 2 * m, H - 2 * m); g.beginPath(); for (let i = 0; i <= 60; i++) { const x = m + (W - 2 * m) * i / 60, l = i % 5 ? 3 * d : m; g.moveTo(x, m); g.lineTo(x, m - l); g.moveTo(x, H - m); g.lineTo(x, H - m + l); } g.stroke();
  g.fillStyle = k; g.textAlign = 'center'; g.globalAlpha = .6; g.font = `italic ${Math.round(clamp(W / d / 38, 15, 28)) * d}px Georgia, 'Times New Roman', serif`; for (const c in HEAD) g.fillText(FAM[c][es() ? 1 : 0], HEAD[c][0] * W, HEAD[c][1] * H + 8 * d);
  g.globalAlpha = .9; g.font = `${12 * d}px Inter, system-ui, sans-serif`; g.fillStyle = css('--k2'); g.textAlign = 'left'; g.fillText(F2('dark', 'oscuro'), 15 * d, H * .5); g.textAlign = 'right'; g.fillText(F2('light', 'claro'), W - 15 * d, H * .5); g.textAlign = 'center'; if (W / d > 640) g.fillText(F2('standing', 'sostenido'), W * .5, 21 * d); g.fillText(F2('struck', 'golpeado'), W * .5, H - 14 * d); return o;
}
let skT = performance.now();
function skyFrame(now) {
  requestAnimationFrame(skyFrame); if (!PJ || !document.body.classList.contains('front') || $('#obs').classList.contains('on')) return; const c = $('#fsky'); sizeCanvas(c); const W = c.width, H = c.height, d = W / c.clientWidth, g = c.getContext('2d'), dt = Math.min(.05, (now - skT) / 1000); skT = now; if (!W || !Bridge.presets.length) return;
  const key = [W, H, UI.lang, document.body.className, Bridge.presets.length, document.fonts.size].join(); if (key !== ATLAS.key) { ATLAS.stat = skyStatic(W, H, d); ATLAS.key = key; }
  g.clearRect(0, 0, W, H); g.drawImage(ATLAS.stat, 0, 0); const k = css('--k'), ru = css('--ru'), lv = clamp((TELE[11] + TELE[12]) * 2.6, 0, 1), t = performance.now() / 1000;
  /* sand on a plate: it walks where the plate moves and stays where it is still (Chladni) */
  const [n, m] = CH[(((TR.chord % 7) + 7) % 7)], st = lv * .022; g.fillStyle = k; g.globalAlpha = .42; for (const s of ATLAS.sand) { if (st > .0004) { const x = s[0], y = s[1], f = Math.abs(Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y)); s[0] += (Math.random() - .5) * f * st; s[1] += (Math.random() - .5) * f * st * 1.4; if (s[0] < 0 || s[0] > 1 || s[1] < 0 || s[1] > 1) { s[0] = Math.random(); s[1] = Math.random(); } } g.fillRect(s[0] * W, s[1] * H, 1.1 * d, 1.1 * d); } g.globalAlpha = 1;
  const X = i => ATLAS.pos[i][0] * W, Y = i => ATLAS.pos[i][1] * H, mine = [2, 3, 4, 5, 1].map(p => [p, starOf(p)]).filter(x => x[1] >= 0);
  if (!mine.length) { g.fillStyle = ru; g.textAlign = 'center'; g.font = `600 ${14 * d}px Inter, system-ui, sans-serif`; g.fillText(F2('Touch a star to change the sound of this part', 'Toca una estrella para cambiar el sonido de esta parte'), W * .5, H * .53); }
  /* the constellation */
  g.strokeStyle = ru; g.lineWidth = 1.6 * d; for (let a = 0; a + 1 < mine.length; a++) { const x0 = X(mine[a][1]), y0 = Y(mine[a][1]), x1 = X(mine[a + 1][1]), y1 = Y(mine[a + 1][1]), l = Math.hypot(x1 - x0, y1 - y0), q = 15 * d / (l || 1); if (l < 34 * d) continue; g.beginPath(); g.moveTo(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q); g.lineTo(x1 - (x1 - x0) * q, y1 - (y1 - y0) * q); g.stroke(); }
  /* a note rings its star */
  while (VIS.length && t - VIS[0].t > 4) VIS.shift(); for (const v of VIS) { if (v.i === undefined || v.i < 1 || v.i > 5) continue; const s = starOf(v.i); if (s < 0) continue; const a = t - v.t; if (a > 2.4) continue; g.strokeStyle = ru; g.globalAlpha = (1 - a / 2.4) ** 2 * .9; g.lineWidth = (1.8 - a * .6) * d; g.beginPath(); g.arc(X(s), Y(s), (11 + 34 * Math.sqrt(a) * (.5 + (v.vel || 90) / 127)) * d, 0, 7); g.stroke(); } g.globalAlpha = 1;
  const lab = W / d > 760; g.textAlign = 'left'; Bridge.presets.forEach((p, i) => { if (!ATLAS.pos[i]) return; const own = mine.filter(x => x[1] === i), hv = i === ATLAS.hov, r = (own.length ? 5.5 : hv ? 5 : 2.4 + ((i * 7) % 5) * .42) * d; g.fillStyle = own.length ? ru : k; g.beginPath(); g.arc(X(i), Y(i), r, 0, 7); g.fill();
    if (own.length) { const s = own.some(x => x[0] === UI.sel); g.strokeStyle = ru; g.lineWidth = (s ? 2.4 : 1.2) * d; g.beginPath(); g.arc(X(i), Y(i), 11 * d, 0, 7); g.stroke(); }
    if (lab || own.length || hv) { const big = own.length || hv, right = ATLAS.pos[i][0] > .88; g.font = `italic ${(big ? 19 : 14) * d}px Georgia, 'Times New Roman', serif`; g.fillStyle = k; g.globalAlpha = big ? 1 : .72; g.textAlign = right ? 'right' : 'left'; const o = (own.length ? 16 : 8) * d * (right ? -1 : 1); if (big) { const w = g.measureText(p.n).width; g.save(); g.fillStyle = css('--pap'); g.globalAlpha = .86; g.fillRect(X(i) + (right ? o - w - 3 * d : o - 3 * d), Y(i) - 14 * d, w + 6 * d, 20 * d); g.restore(); } g.fillText(p.n, X(i) + o, Y(i) + 5 * d); if (own.length) { g.font = `${12 * d}px Inter, system-ui, sans-serif`; g.fillStyle = ru; g.fillText(own.map(x => partName(x[0])).join(', '), X(i) + o, Y(i) + 20 * d); } g.globalAlpha = 1; } });
  $$('#flow .ln').forEach(l => { const q = TR.playing ? TR.pos[+l.dataset.p] : -1; if (l._q === q) return; l._q = q; l.querySelectorAll('.nw').forEach(x => x.classList.remove('nw')); const x = l.querySelector(`.cl[data-q="${q}"]`); if (x) x.classList.add('nw'); });
  const ci = TR.playing ? TR.chordIdx : -1; if (ATLAS.ci !== ci) { ATLAS.ci = ci; $$('#fbot select[data-ch]').forEach(s => (s.style.color = +s.dataset.ch === ci ? ru : '')); }
}
