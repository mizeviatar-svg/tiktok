// THE SONG: every sound is synthesized from the events in score.js -> out/music.wav
const path = require('path');
const { SR, Bus, reverb, pingpong } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const sc = require('./score');
const { T, BEAT, DURATION, m, ev, clock } = sc;
const bus = () => new Bus(Math.ceil(DURATION * SR));
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), brass = bus(), fx = bus(), verb = bus(), dly = bus();
const st = (b, x, t, g, v = 0) => { b.addStereo(x.L, x.R, t, g); if (v) verb.addStereo(x.L, x.R, t, v); };
const mo = (b, x, t, g, v = 0, pan = 0) => { b.addMono(x, t, g, pan); if (v) verb.addMono(x, t, v); };
const K = I.kick({ punch: 1.3, tail: 0.4 }), SN = I.snare(), CL = I.clap(), CR = I.crash(18), HH = [I.hat(false, 11), I.hat(false, 12)];
const hit = (t, g = 1) => { mo(drums, K, t, g); mo(fx, I.thud(70, 0.14), t, 0.7 * g, 0.2); mo(fx, I.subBoom(1.8), t, 0.6 * g); };

// ---------- harmony: dark strings, thinner in the grief, wide open on the drop ----------
for (const c of sc.chords) {
  const drop = c.t0 >= ev.drop && c.t0 < ev.end, sad = c.t0 >= ev.grief && c.t0 < ev.march, t1 = Math.min(c.t1, c.t0 < ev.hit ? ev.hit : c.t0 < ev.breath ? ev.breath : DURATION), d = t1 - c.t0;
  for (const n of c.notes) { st(pad, I.strings(n, d, { attack: drop ? 0.04 : 0.45, bright: drop ? 1.3 : 0.6 }), c.t0, drop ? 0.13 : sad ? 0.06 : 0.09, 0.04); if (!sad) st(pad, I.padNote(n - 12, d, { cutoff: drop ? 2400 : 700 }), c.t0, 0.06); }
  if (!sad) mo(bass, I.bass(c.bass + (drop ? 12 : 0) + (c.bass < 28 ? 12 : 0), d * 0.98, { bright: 0.3, sub: 1 }), c.t0, drop ? 0.25 : 0.32);
}
// ---------- heartbeat under the danger, ticking when time runs out ----------
const HB = I.heartbeat();
for (let b = 0.0; b < 24; b += 2) { const t = T(0, b); if (t < ev.lunge - 0.2 && t > 0.1) mo(drums, HB, t, 0.55); }
for (let b = 8; b < 12; b += 0.5) mo(fx, I.woodTick(b % 1 ? 1.3 : 1), T(0, b), 0.16, 0.05);
// ---------- the knight's theme ----------
for (const n of sc.box) { const alone = n.t > ev.grief && n.t < ev.march; mo(keys, I.musicBox(n.midi + 12), n.t, 0.2, 0.2); mo(keys, I.epiano(n.midi, n.dur + 0.4), n.t, alone ? 0.22 : 0.14, 0.12); dly.addMono(I.musicBox(n.midi + 12), n.t, 0.07); }
for (const n of sc.brass) { st(brass, I.brassNote(n.midi, n.dur * 0.95), n.t, 0.3, 0.12); st(brass, I.brassNote(n.midi - 12, n.dur * 0.95, { bright: 0.8, seed: 99 }), n.t, 0.2, 0.06); st(brass, I.strings(n.midi + 12, n.dur, { attack: 0.03, bright: 1.4 }), n.t, 0.12, 0.06); }

// ---------- moves on the board ----------
mo(fx, I.woodTick(0.7), ev.push, 0.7, 0.2); hit(ev.push, 0.65);
mo(fx, I.bell(m('D6'), 0.7), ev.push, 0.14, 0.12);
mo(fx, I.noiseSweep(0.34, 500, 5000, { shape: (x) => x * x, pink: true }), ev.queen - 0.34, 0.5); hit(ev.queen, 0.9);
for (const n of ['D3', 'Ab3', 'D4']) st(brass, I.brassNote(m(n), 0.6, { stab: true }), ev.queen, 0.26, 0.12);
mo(fx, I.bwomp(), ev.threat, 0.5, 0.2); mo(drums, I.timpani(m('D2')), ev.threat, 0.7, 0.2);
mo(fx, I.noiseSweep(0.8, 300, 6000, { shape: (x) => x ** 3, pink: true }), ev.leapCut - 0.8, 0.35);
mo(drums, I.timpani(m('A2')), ev.leapCut, 0.6, 0.2);
mo(fx, I.noiseSweep(BEAT - 0.06, 400, 3800, { pink: true }), ev.leap, 0.5, 0.1);
hit(ev.land, 1); mo(drums, CR, ev.land, 0.25, 0.1); for (const n of ['A4', 'C#5', 'E5', 'A5']) mo(fx, I.bell(m(n), 1.1), ev.land, 0.1, 0.12);
for (let i = 0; i < 5; i++) mo(drums, I.tom(90 + i * 14, 0.22), T(5, 2.6) + i * BEAT / 6, 0.3 + i * 0.05);
mo(fx, I.noiseSweep(0.2, 800, 8000, { shape: (x) => x * x }), ev.lunge - 0.04, 0.4);
hit(ev.hit, 1.25); mo(drums, CR, ev.hit, 0.45, 0.25); mo(fx, I.thwack(), ev.hit, 0.8, 0.3); for (let i = 0; i < 4; i++) mo(fx, I.glass(i + 1, { size: 1.3 }), ev.hit + i * 0.09, 0.4 - i * 0.07, 0.25, i % 2 ? 0.4 : -0.4);
st(brass, I.brassNote(m('D2'), 1.1, { bright: 0.7 }), ev.hit, 0.45, 0.25);
// ---------- grief: glass still falling, wind, the scarf ----------
mo(fx, I.noiseSweep(ev.march - ev.grief, 300, 650, { q: 0.6, pink: true }), ev.grief, 0.13);
for (let i = 0; i < 9; i++) mo(fx, I.ting(m('D6') + [0, 3, 7, 10, 12][i % 5], { seed: i }), ev.grief + 0.25 + i * 0.23 + (i % 3) * 0.05, 0.05 - i * 0.003, 0.05, (i % 3 - 1) * 0.5);
mo(fx, I.paperFwip(0.5), ev.scarfDown, 0.25, 0.2);
mo(fx, I.noiseSweep(0.8, 400, 2600, { pink: true }), ev.wear - 0.6, 0.3, 0.1);
['F5', 'A5', 'C6', 'F6'].forEach((n, i) => mo(keys, I.bell(m(n), 1.2), ev.wear + i * 0.07, 0.1, 0.16)); mo(fx, I.subBoom(1.6), ev.wear, 0.45);
// ---------- the build ----------
clock.eachStep(9, 11, 8, (t, b, s) => { if (t >= ev.breath - BEAT * 0.4) return; const k = (t - ev.march) / (ev.breath - ev.march); mo(drums, I.timpani(m(b === 9 ? 'G2' : 'A2'), { decay: 0.5, seed: s + 1 }), t, 0.25 + 0.45 * k, 0.08); if (b === 10) mo(drums, SN, t, 0.12 + 0.2 * k); });
for (const n of ['G4', 'Bb4', 'D5']) st(pad, I.strings(m(n), T(10) - T(9), { attack: 0.8, bright: 1.1 }), ev.march, 0.1, 0.08); // the golden queen
hit(ev.refuse, 0.9); mo(drums, CR, ev.refuse, 0.3, 0.15); for (let i = 0; i < 5; i++) mo(fx, I.glass(i + 9, { size: 1.6 }), ev.refuse + i * 0.07, 0.42 - i * 0.05, 0.2, (i % 3 - 1) * 0.5);
mo(fx, I.noiseSweep(ev.breath - ev.refuse, 200, 8500, { q: 0.9, shape: (x) => x * x, pink: true }), ev.refuse, 0.5);
// ---------- the drop ----------
hit(ev.drop, 1.3); mo(drums, CR, ev.drop, 0.55, 0.3); mo(drums, I.timpani(m('D2'), { decay: 1.8 }), ev.drop, 1, 0.3); mo(fx, I.subBoom(2.6), ev.drop, 0.8);
const kicks = [];
clock.eachStep(11, 14, 16, (t, b, s) => {
  if ((b === 13 && s >= 10) || (b === 12 && s >= 14)) return; // a held breath before the mate, and before the end
  if (s % 8 === 0 || s === 6 || s === 11) { mo(drums, K, t, s % 8 ? 0.6 : 0.95); kicks.push(t); }
  if (s % 8 === 4) { mo(drums, CL, t, 0.55, 0.2); mo(drums, SN, t, 0.45, 0.1); }
  mo(drums, HH[s % 2], t, s % 4 === 2 ? 0.24 : 0.11, 0, -0.3);
  if (s % 2 === 0) mo(drums, I.tom(s % 8 === 0 ? 75 : 95, 0.2, s + 3), t, 0.22);
});
sc.ev.seals.forEach((t, i) => { mo(fx, I.thwack(), t, 0.4, 0.1); mo(fx, I.bell(m(['D5', 'F5', 'A5', 'C6', 'D6'][i]), 0.4), t, 0.22, 0.1, i % 2 ? 0.3 : -0.3); });
hit(ev.mate, 1.3); mo(drums, CL, ev.mate, 0.9, 0.25); mo(drums, SN, ev.mate, 0.8); mo(fx, I.thwack(), ev.mate, 0.7); mo(drums, CR, ev.mate, 0.5, 0.25); mo(fx, I.glass(33, { size: 2 }), ev.mate + 0.45, 0.6, 0.3); mo(fx, I.thud(55, 0.25), ev.mate + 0.45, 0.8, 0.2);
// ---------- the last picture ----------
mo(fx, I.noiseSweep(DURATION - ev.end, 250, 500, { q: 0.6, pink: true }), ev.end, 0.1); mo(fx, I.subBoom(2), ev.end, 0.35);

MIX.sidechain([pad, bass], kicks);
const stems = { drums, bass, pad, keys, brass, fx, verb: reverb(verb, { room: 0.9, damp: 0.3 }), dly: pingpong(dly, BEAT * 0.75, 0.42, 3500) };
const GAIN = { drums: 0.55, bass: 0.6, pad: 1.6, keys: 1.3, brass: 1.7, fx: 0.7, verb: 1, dly: 1 };
const out = path.join(__dirname, 'out'); require('fs').mkdirSync(out, { recursive: true });
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 24); MIX.gate(mix, ev.breath, ev.drop); MIX.gate(mix, ev.mate - BEAT / 4, ev.mate); MIX.fadeOut(mix, DURATION - 1.5, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: parseFloat(process.env.LUFS || '-13.5') });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION}s, ${M.lufs} LUFS)`);
