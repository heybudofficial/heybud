/* Everything the world says and links to. Edit names, lines and links here. */
(function () {
  const HB = window.HB, SC = 'https://soundcloud.com/';

  HB.LINKS = { soundcloud: SC + 'heybudofficial', instagram: 'https://www.instagram.com/heybudofficial/', facebook: 'https://www.facebook.com/heybudofficial/', email: 'heybudofficial@gmail.com' };

  /* rec: one of the five records in Bud's set. at: a mixtape hidden in the city (x, height above ground, z) */
  HB.TRACKS = [
    { id: 'feeldat', t: 'FEELDAT. (EDIT)', kind: 'Track', url: SC + 'heybudofficial/feeldat', rec: 'bass' },
    { id: 'humba', t: 'HUMBA.', kind: 'Track', len: '2:25', url: SC + 'heybudofficial/heybud-humba', rec: 'drums' },
    { id: 'energy', t: 'ENERGY.', kind: 'Track', len: '2:36', url: SC + 'heybudofficial/energy', rec: 'lead' },
    { id: 'orange', t: 'ORANGE BLOSSOMS.', kind: 'Track', len: '3:04', url: SC + 'heybudofficial/orange-blossoms-final', rec: 'chords' },
    { id: 'tale', t: 'A TALE ONCE TOLD.', kind: 'Track', url: SC + 'heybudofficial/a-tale-once-told-heybud', rec: 'vox' },
    { id: 'pg3', t: 'HeyBud!\u2019s PlayGround Vol. 3', kind: 'Mix', url: SC + 'heybudofficial/hbpg3', at: [-9.2, 5.9, 11.4] },
    { id: 'pg2', t: 'HeyBud!\u2019s PlayGround VOL. 2', kind: 'Mix', url: SC + 'heybudofficial/vol-2', at: [14.4, 8.4, 27.6] },
    { id: 'pg15', t: 'HeyBud!\u2019s PlayGround vol. 1.5', kind: 'Mix', len: '31:16', url: SC + 'heybudofficial/goldies', at: [34, 1.0, 88] },
    { id: 'pg1', t: 'HeyBud!\u2019s PlayGround Vol. 1', kind: 'Mix', url: SC + 'heybudofficial/heybuds-playground-vol-1', at: [-104, 1.0, 34] },
    { id: 'gem', t: 'AllTheHomies Live @ Gem & Jam 2022 ft. HeyBud!', kind: 'Live set', len: '51:35', url: SC + 'heybudofficial/heybud-live-gem-and-jam-arizona-2022', at: [0, 20, -100.5] },
    { id: 'sunbar', t: 'Live @ Sunbar Tempe 5.1.21', kind: 'Live set', url: SC + 'heybudofficial/coles-mix', at: [100, 1.0, -36] }
  ];
  HB.TAPES = HB.TRACKS.filter((t) => t.at);
  HB.EXTRA = [{ t: 'Want It by Kumarion (HeyBud! Remix ft. Zonii)', kind: 'Remix', url: SC + 'heybudofficial/sets/want-it-kumarion-heybud-remix' }];

  /* x east, z south, r radius, h ground height, in: how far in the streets run */
  HB.PL = {
    pad: { n: 'LAUNCHPAD', sub: 'Next stop, the moon.', x: 0, z: 80, r: 18, h: 1.2, c: 0xff3b8a, in: .74 },
    play: { n: 'THE PLAYGROUND', sub: 'Every volume of it.', x: 0, z: 22, r: 25, h: 1.7, c: 0x8a3bff, in: .40 },
    feel: { n: 'FEELDAT.', sub: 'You\u2019ll know it when you feel it.', x: -56, z: 60, r: 20, h: 1.6, c: 0x7a2bff, stem: 'bass', in: .98 },
    orange: { n: 'ORANGE BLOSSOMS.', sub: 'Not intended for the average listener.', x: -84, z: -2, r: 25, h: 3.0, c: 0xff8a1f, stem: 'chords', in: .84 },
    humba: { n: 'HUMBA.', sub: 'HUMBA.', x: -52, z: -64, r: 21, h: 4.2, c: 0xff2436, stem: 'drums', in: .92 },
    city: { n: 'DOWNTOWN', sub: 'Look up.', x: 0, z: -84, r: 27, h: 2.6, c: 0x19c8ff, in: .46 },
    tale: { n: 'A TALE ONCE TOLD.', sub: 'Four pages missing.', x: 57, z: -60, r: 22, h: 3.4, c: 0xff4fc4, stem: 'vox', in: .80 },
    energy: { n: 'ENERGY.', sub: 'Mind the pylons.', x: 84, z: 4, r: 24, h: 5.0, c: 0x19d8ff, stem: 'lead', in: .74 },
    gallery: { n: 'SAGE\u2019S GALLERY', sub: 'Where this whole city came from.', x: 54, z: 62, r: 14, h: 1.8, c: 0xb14bff, in: .74 },
    stage: { n: 'MAiN STAGE', sub: 'The moon. Tonight.', x: 600, z: 0, r: 27, h: 0, c: 0xff2ad4, moon: 1 }
  };
  HB.PATHS = [['pad', 'play'], ['play', 'city'], ['play', 'feel'], ['play', 'orange'], ['play', 'humba'], ['play', 'tale'], ['play', 'energy'], ['play', 'gallery'], ['pad', 'gallery'], ['pad', 'feel'], ['feel', 'orange'], ['orange', 'humba'], ['humba', 'city'], ['city', 'tale'], ['tale', 'energy'], ['energy', 'gallery']];

  /* The set. Each record also turns one part of the city's music back on. */
  HB.STEM = {
    bass: { n: 'FEELDAT.', part: 'bass', c: '#8a3bff', place: 'feel' },
    drums: { n: 'HUMBA.', part: 'drums', c: '#ff2436', place: 'humba' },
    lead: { n: 'ENERGY.', part: 'lead', c: '#19d8ff', place: 'energy' },
    chords: { n: 'ORANGE BLOSSOMS.', part: 'chords', c: '#ff8a1f', place: 'orange' },
    vox: { n: 'A TALE ONCE TOLD.', part: 'vocals', c: '#ff4fc4', place: 'tale' }
  };
  HB.PRICE = { juice: 15, jbit: 50 };
  HB.ORDER = ['bass', 'drums', 'lead', 'chords', 'vox'];
  for (const t of HB.TRACKS) if (t.rec) HB.STEM[t.rec].track = t;


  /* The places behind the doors, drawn in letters. Each letter is two metres of floor.
     # wall  . floor  : drop  1-3 raised  b block  p plate  c crystal  t crystal on a timer  x y z crystals in order  k crate  * cracked boulder  v fan  h socket  = a moving platform
     s i a o foes  D door  L locked  B the boss  S opens when the room is beaten  X cracked wall  % needs a big HEY!  E way out  K H key  P backstage pass  I the big chest  T TiX  U piece of heart  Z the boss */
  HB.DEEP = {
    feel: { n: 'THE SUB BASEMENT', sub: 'Mind the low end.', stem: 'bass', item: 'bomb', boss: 'clipper', map: [
      '#############################',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########......Z......########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '##############B##############',
      '#........#.........#........#',
      '#.p....p.#.........#..i..i..#',
      '#...P....#.p.......#........#',
      '#.*....*.X.....b...L...o....#',
      '#........#.........#........#',
      '#.b....b.#.......H.#...I....#',
      '#........#.........#........#',
      '##############S##############',
      '##########.........##########',
      '#####....#..s...s..##########',
      '#####.U..X.........##########',
      '#####....#....i....##########',
      '##########.........##########',
      '##########k.......k##########',
      '##########.........##########',
      '##############D##############',
      '##########.........##########',
      '##########.k..s....##########',
      '##########.........##########',
      '##########........k##########',
      '##########.........##########',
      '##############E##############'
    ] },
    humba: { n: 'HEADSPACE', sub: 'It echoes in here.', stem: 'drums', item: 'kicks', boss: 'offbeat', tt: 9, box: { P: { hid: 0, h: 2 }, U: { h: 2 } }, map: [
      '#############################',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########......Z......########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '########.............########',
      '##############B##############',
      '#........#P2.....2U#:::::::K#',
      '#..i..i..#22.....22#:::::::.#',
      '#........#.........#..::::::#',
      '#...o....L.........D..=====.#',
      '#........#.........#..::::::#',
      '#...I....#.........#:::::::.#',
      '#........#.........#:::::::T#',
      '##############S##############',
      '##########t.......t##########',
      '##########..:::::..##########',
      '##########..:::::..##########',
      '##########.........##########',
      '##########..:::::..##########',
      '##########..:::::..##########',
      '##########t.......t##########',
      '##############D##############',
      '##########.........##########',
      '##########..s...s..##########',
      '##########.........##########',
      '##########k.......k##########',
      '##########.........##########',
      '##############E##############'
    ] },
    energy: { n: 'THE POWER PLANT', sub: 'Don\u2019t touch anything that hums.', stem: 'lead', item: 'cord', boss: 'feedback', map: [
      '###############################',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########......Z......#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '###############B###############',
      '#.c:::::..#.........#:::::::::#',
      '#..:::::..D.........D..:::::h.#',
      '#.h:::::..#.........#.h:::::..#',
      '#..:::::h.#....h....#:::::::::#',
      '#P.:::::..#:::::::::#:::::::::#',
      '#..:::::..#:::::::::#.Uh::::..#',
      '#.c:::::..#:::::::::#...::::..#',
      '###########:::::::::###########',
      '#.........#:::::::::#.........#',
      '#..i...i..#:::::::::#.a.....a.#',
      '#.........#..h......#.........#',
      '#....o....#.........#....s....#',
      '#.........L.........D.........#',
      '#....I....#.........#.......H.#',
      '#.........#.........#.........#',
      '###############S###############',
      '          #.........#',
      '          #.........#',
      '          #.p.....p.#',
      '          #...b.....#',
      '          #.........#',
      '          #.........#',
      '          #.........#',
      '          #####E#####'
    ] },
    orange: { n: 'DOWN BY THE ROOTS', sub: 'Smells amazing, though.', stem: 'chords', item: 'glide', boss: 'skip', box: { P: { hid: 0, h: 3 } }, map: [
      '###############################',
      '#########.............#########',
      '#########.v.........v.#########',
      '#########.............#########',
      '#########...3.....3...#########',
      '#########.............#########',
      '#########......Z......#########',
      '#########.............#########',
      '#########...3.....3...#########',
      '#########.............#########',
      '#########.v.........v.#########',
      '#########.............#########',
      '###############B###############',
      '#.........D.........D.........#',
      '#.........#.........#.........#',
      '#..333....#:::::::::#.v:::::::#',
      '#..3P3..v.#:::::::::#:::::::::#',
      '#..333....#::::v::::#:::::::::#',
      '#.........#:::::::::#::::::...#',
      '#.........#.........#::::::.U.#',
      '###############D###############',
      '#.........#.........#.........#',
      '#..a...a..#.........#.p..:....#',
      '#.........#.........#....:..b.#',
      '#....i....#.........#.p..:....#',
      '#.........L.........D.......b.#',
      '#....I....#.........#...:.....#',
      '#.........#.........#.H.:.....#',
      '###############D###############',
      '          #.........#',
      '          #..i...i..#',
      '          #.........#',
      '          #k...s...k#',
      '          #.........#',
      '          #.........#',
      '          #####E#####'
    ] },
    tale: { n: 'THE STACKS', sub: 'Quiet, please.', stem: 'vox', item: 'mic', boss: 'editor', tt: 2.6, map: [
      '###############################',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########......Z......#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '#########.............#########',
      '###############B###############',
      '#.........#t.....P.t#.........#',
      '#.........#.:::::::.#.........#',
      '#....U....#.:::::::.#....T....#',
      '#.........%.........%.........#',
      '#.........#.:::::::.#.........#',
      '#.........#.:::::::.#.........#',
      '#.........#t.......t#.........#',
      '###############%###############',
      '#.........#.........#.........#',
      '#..o...o..#.........#.i.....i.#',
      '#.........#.........#....a....#',
      '#.........#.........#.........#',
      '#.........L.........D.........#',
      '#....I....#.........#.......H.#',
      '#.........#.........#.........#',
      '###############S###############',
      '          #.........#',
      '          #.y.....x.#',
      '          #.........#',
      '          #....z....#',
      '          #.........#',
      '          #.........#',
      '          #####E#####'
    ] }
  };
  /* the one new thing in each of them */
  HB.ITEMS = {
    bomb: { n: '808s', c: '#ff5fb8', p: 'Drop one, then step back. HEY! sends it rolling. Good for cracked walls.', keys: 'Q drops one. HEY! sends it rolling. Good for cracked walls.' },
    kicks: { n: 'KiCKS', c: '#ff2436', p: 'New shoes. Jump again in mid-air.' },
    cord: { n: 'AUX CORD', c: '#19d8ff', p: 'Face a glowing socket and plug in. It pulls you across.', keys: 'Face a glowing socket and press Q. It pulls you across.' },
    glide: { n: 'FRESH BATTERiES', c: '#ff8a1f', p: 'For the propeller. Hold jump to float. Fans will lift you.' },
    mic: { n: 'THE MiC', c: '#ff4fc4', p: 'Your HEY! reaches twice as far, and blows away anything that shushes you.' }
  };

  const left = (S) => HB.ORDER.filter((k) => !S.stems[k]);
  /* who: name, where they stand (relative to the place), what they say given the save state */
  HB.BUDS = {
    woofer: {
      n: 'WOOFER', place: 'pad', at: [5.4, -9.4], v: 0, say(S) {
        if (!S.met.woofer) return { lines: ['Bud! There you are. The rocket\u2019s fueled, the moon\u2019s up, and you play tonight.', 'One problem. I opened your record crate and it\u2019s empty. All five. That\u2019s your whole set.', 'THE AVERAGE LiSTENER took them. He says festivals are \u201ca lot.\u201d He locked one away in every corner of the city and hushed everything around it.', 'You\u2019ll know the spots when you see them. They went gray.', 'Take my GLOW STiCK. Swing it at anything that looks bored. And your HEY! still wakes things up.'], then: 'stick' };
        if (S.done) return { lines: ['You played the moon, Bud. THE MOON.', 'Rocket\u2019s still warm if you want to go again.'], ask: [['Fly to the moon', 'launch'], ['Stay in the city', null]] };
        const l = left(S); if (!l.length) return { lines: ['Five records. That\u2019s the whole set!', 'Climb in, Bud. The moon\u2019s waiting.'], ask: [['Launch', 'launch'], ['Not yet', null]] };
        const hint = { bass: 'FEELDAT. is somewhere under the big speaker, just west of here.', drums: 'HUMBA. is down below the stone heads, up northwest.', lead: 'ENERGY. is inside the power plant, out east.', chords: 'ORANGE BLOSSOMS. is down in the roots of the orange grove, out west.', vox: 'A TALE ONCE TOLD. got shelved under the library, northeast.' };
        return [`${5 - l.length ? `${5 - l.length} back, ${l.length} to go.` : 'Nobody plays the moon with an empty crate.'}`, hint[l[0]]];
      }
    },
    kick: {
      n: 'COACH KiCK', place: 'play', at: [4.5, 12.5], v: 5, say(S) {
        const a = S.met.kick ? ['Back for the HOT LAP? Eight rings, forty-five seconds.'] : ['Bud! Big night. You warmed up? You don\u2019t look warmed up.', 'HOT LAP. Eight rings, forty-five seconds. That\u2019s how you get ready for low gravity.'];
        if (S.lap) a.unshift(`Your best is ${S.lap.toFixed(1)} seconds. My grandma ran it in thirty. She\u2019s a tambourine.`); return { lines: a, ask: [['Start the HOT LAP', 'lap'], ['Not right now', null]] };
      }
    },
    sub: { n: 'LiL\u2019 SUB', place: 'feel', at: [10.5, -11.5], v: -7, say(S) { return S.stems.bass ? ['I felt that in my chest. And I\u2019m mostly chest.'] : S.gates.feel ? ['That\u2019s the door. There\u2019s something down there that\u2019s always in the red.', 'If you find any 808s, step back after you drop one. I learned that the loud way.'] : ['Oh good, somebody with knees. The key to THE SUB BASEMENT is stuck way up there.', 'Get on the big speaker and keep bouncing. Every bounce hits harder than the last.']; } },
    marma: {
      n: 'MARMALADE', place: 'orange', at: [14.2, .8], v: 3, say(S) {
        const a = S.stems.chords ? [S.met.marma2 ? 'Smells like April in Phoenix.' : 'Would you look at that. Smells like April in Phoenix. He really didn\u2019t like that sign.'] : S.gates.orange ? ['Cellar\u2019s open. Watch your step, it goes down a while.'] : S.met.marma ? ['All seven trees, Bud. Get close, then HEY! They\u2019re shy.'] : ['Shh. They\u2019re sleeping. All seven trees closed up when he hushed the place.', 'Your record\u2019s down in the roots. The cellar won\u2019t open until everybody\u2019s up.', 'Walk up to each one and give it a HEY! Get close. They\u2019re shy.'];
        a.push(S.tix ? `Thirsty? You\u2019ve got ${S.tix} TiX.` : 'Come back with some TiX and I\u2019ll pour you something. Try the crates and the tall grass.');
        const ask = [[`Juice box, ${HB.PRICE.juice} TiX`, 'juice']]; if (!S.jbit) ask.push([`Piece of heart, ${HB.PRICE.jbit} TiX`, 'jbit']); ask.push(['Just saying hi', null]); return S.tix ? { lines: a, ask } : a;
      }
    },
    watt: { n: 'WATT', place: 'energy', at: [-15.5, 6.5], v: 8, say(S) { return S.stems.lead ? ['That\u2019s ENERGY. With a period. Very serious.'] : S.gates.energy ? ['Door\u2019s open. Don\u2019t touch anything that hums.', 'Everything hums.'] : ['Four pylons, one tower, zero power. Story of my life.', 'HEY! a pylon and it holds a charge for forty seconds. Light all four before the first one fades.', 'Then the steps come up. The key to the plant is on top.']; } },
    humba: { n: 'BiG HUMBA', place: 'humba', at: [0, -12.6], v: -12, reach: 7.5, say(S) { return S.stems.drums ? ['HUMBA!', '(That\u2019s the nicest thing he\u2019s ever said to anyone.)'] : S.gates.humba ? ['HUMBA.', '(He says watch your head. And watch his.)'] : ['HUMBA.', '\u2026HUMBA.', '(He\u2019s guarding a door. He\u2019ll open it for eight good hits on the drum. HEY! each time the ring closes.)']; } },
    paige: {
      n: 'PAiGE', place: 'tale', at: [0, 5.5], v: 2, say(S) {
        if (S.stems.vox) return ['Come back any time. It\u2019s better out loud.']; if (S.gates.tale) return ['The stacks are open. Quiet in there, please.', 'Sorry. Habit. Be as loud as you like.']; if ((S.pages || []).length >= 4) return { lines: ['You found them all. Sit. I\u2019ll read it to you.', 'There was a kid in the city who heard a song nobody else could hear.', 'He told everyone about it. They said, that\u2019s nice, bud.', 'So he built a rocket out of whatever was lying around, and he painted the song on the side.', 'People say he was trying to leave. He wasn\u2019t. He was going up to play it where everybody could hear.', 'And that\u2019s A TALE ONCE TOLD. The stacks will let you in now.'], then: 'vox' };
        return S.met.paige ? [`${(S.pages || []).length} of 4 pages. The rest are up on the big books.`] : ['You\u2019ve walked into a story that lost its pages. Four of them blew off when he hushed the library.', 'They\u2019re up on the big books. Bring them back and I\u2019ll read it to you. It\u2019s about you, I think.'];
      }
    },
    art: { n: 'ART', place: 'gallery', at: [-4.6, 5.4], v: 4, say() { return ['Careful. The paint\u2019s dry but my feelings aren\u2019t.', 'Everything about how this city looks started with Sage Carlson\u2019s renders. The houses, the trees, the rocket. You.', 'See the kid in the wagon? That\u2019s this street.']; } }
  };
  HB.BOSS = {
    open: ['Oh. Hi. You came all the way to the moon. Could you keep it down? I\u2019m listening to a playlist called Songs.', 'I like music. I like all of it exactly the same amount.', 'I took your records because I could tell they were trying to make me feel something.'],
    hits: ['Hm.', 'Is my foot moving? Why is my foot moving?', '\u2026Hold on.'],
    cracks: ['Hey.', 'Those were noise cancelling.', 'Oh no. I can hear all of it.'],
    end: ['Wait.', 'Run that back.', '\u2026Okay. That\u2019s above average.']
  };
  HB.CREDITS = [['Bud\u2019s set', 'FEELDAT. HUMBA. ENERGY.'], ['Bud\u2019s set', 'ORANGE BLOSSOMS. A TALE ONCE TOLD.'], ['Last song of the night', 'TAKE MEE RMX'], ['HeyBud!', 'A dreamer\u2019s project. Phoenix, AZ'], ['Visuals', 'Sage Carlson'], ['Starring', 'Woofer, Tweeter, Coach Kick, Lil\u2019 Sub, Marmalade, Watt, Big Humba, Paige, Art'], ['And introducing', 'The Average Listener']];
})();
