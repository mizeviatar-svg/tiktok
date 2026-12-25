// THE SCORE: the single timeline that both the picture (film.js) and the sound (song.js) read.
// The game (checked by tools/verify_game.py): 1.f7 Qd8 2.Ng5+!! Qxg5 3.f8=N#
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, placeBar, makeChords } = MU;
  const FPS = 30, FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H), WIDE = false;
  const clock = makeClock({ bpm: 96, offset: 0 }); // 1 beat = 0.625s, 1 bar = 2.5s
  const { T, BEAT } = clock;
  const DURATION = T(16);

  const ev = {
    push: T(1),          // f6-f7 lands
    queen: T(2),         // Qb6-d8 lands
    threat: T(2, 2),     // beam down the d-file at the white king
    close: T(3),         // cut: knight and pawn, low camera
    look: T(3, 2),
    leapCut: T(5),       // cut back to the board, knight takes off
    leap: T(5, 1), land: T(5, 2), // Ng5+!!
    lunge: T(6) - 0.2, hit: T(6), // Qxg5
    grief: T(6, 2),      // cut: darkness, the scarf falls
    scarfDown: T(7, 2),
    wear: T(8, 2),       // the pawn takes the scarf
    march: T(9),         // cut: ghost of a queen over the pawn
    refuse: T(10),       // the ghost shatters
    breath: T(10, 3),    // silence
    drop: T(11),         // f8=N#
    check: T(12),        // cut to the board: the net closes
    seals: [0, 1, 2, 3, 4].map((i) => T(12, 1 + i * 0.5)), // the 5 squares the king cannot use
    mate: T(13),         // the king cracks and falls
    end: T(14),          // the last picture
  };
  const S = { intro: [0, T(3)], close: [T(3), T(5)], sacrifice: [T(5), T(6, 2)], grief: [T(6, 2), T(9)], build: [T(9), ev.breath], breath: [ev.breath, ev.drop], drop: [ev.drop, ev.end], outro: [ev.end, DURATION] };

  const { chords, chordAt } = makeChords(clock, {
    Dm: { notes: ['A3', 'D4', 'F4'], bass: 'D2' }, Bb: { notes: ['Bb3', 'D4', 'F4'], bass: 'Bb1' },
    Gm: { notes: ['G3', 'Bb3', 'D4'], bass: 'G1' }, A: { notes: ['A3', 'C#4', 'E4'], bass: 'A1' },
    F: { notes: ['A3', 'C4', 'F4'], bass: 'F1' }, C: { notes: ['G3', 'C4', 'E4'], bass: 'C2' },
    D: { notes: ['A3', 'D4', 'F#4'], bass: 'D2' },
  }, [
    [0, 0, 4, 'Dm'], [1, 0, 4, 'Dm'], [2, 0, 4, 'Bb'], [3, 0, 4, 'Dm'], [4, 0, 4, 'Bb'], [5, 0, 4, 'A'],
    [6, 2, 2, 'Dm'], [7, 0, 4, 'Bb'], [8, 0, 2, 'F'], [8, 2, 2, 'C'], [9, 0, 4, 'Gm'], [10, 0, 3, 'A'],
    [11, 0, 4, 'Dm'], [12, 0, 4, 'Bb'], [13, 0, 2, 'F'], [13, 2, 2, 'C'], [14, 0, 4, 'Bb'], [15, 0, 4, 'D'],
  ]);

  // the knight's theme: music box while he lives, alone when he is gone, brass when the pawn becomes him
  const TH = {
    a: [['D5', 0, 2], ['A5', 2, 2], ['G5', 4, 1], ['F5', 5, 1], ['E5', 6, 2]],
    b: [['F5', 0, 2], ['D5', 2, 2], ['Bb4', 4, 1], ['C5', 5, 1], ['D5', 6, 2]],
    c: [['C5', 0, 2], ['A4', 2, 2], ['G4', 4, 2], ['C5', 6, 2]],
    e: [['F5', 0, 2], ['D5', 2, 2], ['E5', 4, 1], ['F5', 5, 1], ['G5', 6, 2]],
    z: [['F#5', 0, 8]],
  };
  const box = [...placeBar(clock, TH.a, 3), ...placeBar(clock, TH.b, 4), ...placeBar(clock, TH.b, 7), ...placeBar(clock, TH.c, 8), ...placeBar(clock, TH.e, 14), ...placeBar(clock, TH.z, 15)];
  const brass = [...placeBar(clock, TH.a, 11), ...placeBar(clock, TH.b, 12), ...placeBar(clock, TH.c, 13)];

  const captions = [
    { t: 0.25, end: T(1, 3.4), text: 'החייל הכי קטן על הלוח' },
    { t: T(3, 0.3), end: T(4, 3.2), text: 'והפרש ששמר עליו' },
    { t: T(9, 0.2), end: T(10) - 0.05, text: 'כולם חיכו למלכה' },
    { t: T(11, 1), end: T(12) - 0.1, text: 'הוא בחר להיות פרש', hero: true },
    { t: T(14, 1), end: T(15, 2.6), text: 'בשבילו.', hero: true },
  ];
  const av = (t) => ({ t, sync: 'av' });
  const markers = { push: av(ev.push), queen: av(ev.queen), threat: ev.threat, close: ev.close, land: av(ev.land), hit: av(ev.hit), scarf: ev.scarfDown, wear: ev.wear, march: ev.march, refuse: av(ev.refuse), drop: av(ev.drop), check: ev.check, mate: av(ev.mate), end: ev.end };
  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, m, chords, chordAt, ev, markers, box, brass, captions };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
