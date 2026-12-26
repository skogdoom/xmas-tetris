// Old melodies in the public domain, plus one written for this game ("yule").
// A note is NAME or NAME:BEATS, "-" is a rest and "|" separates bars.
// Each bar has one chord.

const SOURCES = {
  // God Rest Ye Merry, Gentlemen (English, 1700s or earlier)
  godRest: {
    beatsPerBar: 4,
    melody: `-:3 E4 | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 | B4:3 E4
      | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 | B4:3 B4
      | C5 A4 B4 C5 | D5 E5 B4 A4 | G4 E4 F#4 G4 | A4:2 G4 A4
      | B4:2 C5 B4 | B4 A4 G4 F#4 | E4:2 G4:.5 F#4:.5 E4 | A4:2 G4 A4
      | B4 C5 D5 E5 | B4 A4 G4 F#4 | E4:4`,
    chords: 'Em Em Em Em Bm Em Em Em Bm Am G Em D G Em Em D G Bm Em',
  },
  // Written for X-tris: a round dance in the old Dorian mode
  yule: {
    beatsPerBar: 6,
    melody: `D4:2 D4 F4:2 G4 | A4:2 A4 C5:2 A4 | G4:2 E4 C4:2 E4 | F4:2 G4 A4:3
      | D5:2 D5 C5:2 A4 | G4:2 A4 B4:2 G4 | A4:2 F4 E4:2 C4 | D4:3 D4:3
      | A4 G4 A4 D5:2 A4 | C5 B4 A4 G4:3 | F4 E4 F4 A4:2 F4 | E4:2 D4 C4:3
      | D4:2 F4 A4:2 D5 | C5:2 A4 G4:2 B4 | A4:2 F4 E4:2 C4 | D4:6`,
    chords: 'Dm F C Dm Dm G Am Dm Dm C F C Dm G Am Dm',
  },
  // Good King Wenceslas (tune from the 1200s)
  wenceslas: {
    beatsPerBar: 4,
    melody: `G4 G4 G4 A4 | G4 G4 D4:2 | E4 D4 E4 F#4 | G4:2 G4:2
      | G4 G4 G4 A4 | G4 G4 D4:2 | E4 D4 E4 F#4 | G4:2 G4:2
      | D5 C5 B4 A4 | B4 A4 G4:2 | E4 D4 E4 F#4 | G4:2 G4:2
      | D4 D4 E4 F#4 | G4 G4 A4:2 | D5 C5 B4 A4 | G4:2 C5:2 | G4:4 | -:4`,
    chords: 'G G C G G G C G G G C G D G G C G G',
  },
  // Deck the Halls (Welsh, 1500s)
  deck: {
    beatsPerBar: 4,
    melody: `G4:1.5 F4:.5 E4 D4 | C4 D4 E4 C4 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 | C4 B3 C4:2
      | G4:1.5 F4:.5 E4 D4 | C4 D4 E4 C4 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 | C4 B3 C4:2
      | D4:1.5 E4:.5 F4 D4 | E4:1.5 F4:.5 G4 D4 | E4:.5 F#4:.5 G4 A4:.5 B4:.5 C5 | B4 A4 G4:2
      | G4:1.5 F4:.5 E4 D4 | C4 D4 E4 C4 | A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 | E4 D4 C4:2`,
    chords: 'C C G C C C G C G C C G C C F C',
  },
  // Jingle Bells (James Lord Pierpont, 1857)
  jingle: {
    beatsPerBar: 4,
    melody: `E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4
      | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2
      | E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4
      | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4
      | G3 E4 D4 C4 | G3:4 | G3 E4 D4 C4 | A3:4 | A3 F4 E4 D4 | B3:4 | G4 G4 F4 D4 | E4:4
      | G3 E4 D4 C4 | G3:4 | G3 E4 D4 C4 | A3:3 A3 | A3 F4 E4 D4 | G4 G4 G4 G4 | A4 G4 F4 D4 | C4:2 G4:2`,
    chords: 'C C C C F C G G C C C C F C G C C C C F F G G C C C C F F G G C',
  },
  // Silent Night (Franz Xaver Gruber, 1818)
  silent: {
    beatsPerBar: 3,
    melody: `G4:1.5 A4:.5 G4 | E4:3 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | B4:3 | C5:2 C5 | G4:3
      | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3
      | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3
      | D5:2 D5 | F5:1.5 D5:.5 B4 | C5:3 | E5:3 | C5 G4 E4 | G4:1.5 F4:.5 D4 | C4:3 | -:3`,
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C',
  },
  // Joy to the World (Lowell Mason, 1839)
  joy: {
    beatsPerBar: 4,
    melody: `C5:2 B4:1.5 A4:.5 | G4:3 F4 | E4:2 D4:2 | C4:3 G4 | A4:3 A4 | B4:3 B4 | C5:3 C5
      | C5 B4 A4 G4 | G4:1.5 F4:.5 E4 C5 | C5 B4 A4 G4 | G4:1.5 F4:.5 E4 E4
      | E4 E4 E4 E4:.5 F4:.5 | G4:3 F4:.5 E4:.5 | D4 D4 D4 D4:.5 E4:.5 | F4:3 E4:.5 D4:.5
      | C4 C5:2 A4 | G4:1.5 F4:.5 E4 F4 | E4:2 D4:2 | C4:4 | -:4`,
    chords: 'C C G C F G C C C C C C C G G F C G C C',
  },
  // Äppelbo gånglåt, a walking tune from Dalarna, after Ärtbergs-Kalle (1800s). The upbeat is at the end.
  appelbo: {
    beatsPerBar: 2,
    melody: `G4:.5 G4:.25 D4:.25 G4:.5 B4:.5 | D5 D5:.5 B4:.25 C5:.25 | D5:.5 B4:.25 C5:.25 D5:.5 D5:.25 E5:.25 | C5:.25 D5:.25 C5:.25 B4:.25 A4:.5 A4:.25 B4:.25
      | C5:.5 C5:.25 D5:.25 E5:.5 D5:.25 C5:.25 | B4:.25 C5:.25 B4:.25 A4:.25 G4:.5 F#4:.25 G4:.25 | A4:.25 B4:.25 A4:.25 F#4:.25 D4:.5 E4:.25 F#4:.25 | G4:1.5 D4:.5
      | G4:.5 G4:.25 D4:.25 G4:.5 B4:.5 | D5 D5:.5 B4:.25 C5:.25 | D5:.5 B4:.25 C5:.25 D5:.5 D5:.25 E5:.25 | C5:.25 D5:.25 C5:.25 B4:.25 A4:.5 A4:.25 B4:.25
      | C5:.5 C5:.25 D5:.25 E5:.5 D5:.25 C5:.25 | B4:.25 C5:.25 B4:.25 A4:.25 G4:.5 F#4:.25 G4:.25 | A4:.25 B4:.25 A4:.25 F#4:.25 D4:.5 E4:.25 F#4:.25 | G4:1.5 B4:.25 D5:.25
      | G5:.5 G5:.5 G5:.5 F#5:.25 E5:.25 | F#5:.5 F#5:.5 F#5:.5 G5:.25 F#5:.25 | E5:.5 E5:.5 E5:.25 G5:.25 F#5:.25 E5:.25 | E5:.5 D5:.25 C#5:.25 D5:.5 E5:.25 D5:.25
      | C5:.5 C5:.25 B4:.25 A4:.5 G4:.25 A4:.25 | B4:.25 C5:.25 B4:.25 A4:.25 G4:.5 F#4:.25 G4:.25 | A4:.25 B4:.25 A4:.25 F#4:.25 D4:.5 E4:.25 F#4:.25 | G4:1.5 B4:.25 D5:.25
      | G5:.5 G5:.5 G5:.5 F#5:.25 E5:.25 | F#5:.5 F#5:.5 F#5:.5 G5:.25 F#5:.25 | E5:.5 E5:.5 E5:.25 G5:.25 F#5:.25 E5:.25 | E5:.5 D5:.25 C#5:.25 D5:.5 E5:.25 D5:.25
      | C5:.5 C5:.25 B4:.25 A4:.5 G4:.25 A4:.25 | B4:.25 C5:.25 B4:.25 A4:.25 G4:.5 F#4:.25 G4:.25 | A4:.25 B4:.25 A4:.25 F#4:.25 D4:.5 E4:.25 F#4:.25 | G4:1.5 D4:.5`,
    chords: 'G G G D C G D G G G G D C G D G G D Em D Am G D G G D Em D Am G D G',
  },
  // Slängpolska after Byss-Kalle (Carl Ersson Bössa, 1783-1847), who played the nyckelharpa
  slangpolska: {
    beatsPerBar: 3,
    melody: `D5:.75 B4:.25 G4:.5 G4:.5 B4:.25 G4:.25 B4:.25 D5:.25 | A4:.75 B4:.25 G4:.5 G4:.5 B4:.25 G4:.25 B4:.25 D5:.25 | C5:.25 B4:.25 C5:.25 E5:.25 D5:.5 B4:.25 D5:.25 C5:.25 B4:.25 A4:.25 G4:.25 | F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G4:.25 F#4:.25 E4:.25 D4
      | D5:.75 B4:.25 G4:.5 G4:.5 B4:.25 G4:.25 B4:.25 D5:.25 | A4:.75 B4:.25 G4:.5 G4:.5 B4:.25 G4:.25 B4:.25 D5:.25 | C5:.25 B4:.25 C5:.25 E5:.25 D5:.5 B4:.25 D5:.25 C5:.25 B4:.25 A4:.25 G4:.25 | F#4:.25 G4:.25 A4:.25 B4:.25 A4:.5 B4:.25 A4:.25 G4
      | D5:.5 D5:.5 D5:.5 E5:.25 F#5:.25 G5:.5 G5:.5 | G5:.5 F#5:.25 E5:.25 D5:.5 E5:.25 F#5:.25 G5:.5 B4:.5 | C5:.25 B4:.25 C5:.25 E5:.25 D5:.5 B4:.25 D5:.25 C5:.25 B4:.25 A4:.25 G4:.25 | F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G4:.25 F#4:.25 E4:.25 D4
      | D5:.5 D5:.5 D5:.5 E5:.25 F#5:.25 G5:.5 G5:.5 | G5:.5 F#5:.25 E5:.25 D5:.5 E5:.25 F#5:.25 G5:.5 B4:.5 | C5:.25 B4:.25 C5:.25 E5:.25 D5:.5 B4:.25 D5:.25 C5:.25 B4:.25 A4:.25 G4:.25 | F#4:.25 G4:.25 A4:.25 B4:.25 A4:.5 B4:.25 A4:.25 G4`,
    chords: 'G G C D G G C D G G C D G G C D',
  },
  // Helan går (Swedish, 1800s), sung before the first glass
  helan: {
    beatsPerBar: 4,
    melody: `B4:2 D5:2 | G4:3 B4 | A4 A4:.5 A4:.5 A4 A4 | B4 G4 G4:2
      | B4:2 D5:2 | G4:3 B4 | A4 A4:.5 A4:.5 A4 A4 | G4:3 G4
      | A4 D4 D4 D4 | B4 G4 G4:2 | A4 D4 D4 D4 | B4 G4 G4:2
      | B4:2 D5:2 | G5:3 G5 | F#5 F#5:.5 F#5:.5 F#5 F#5 | G5:4`,
    chords: 'G G D G G G D G D G D G G C D G',
  },
};

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A4" to a MIDI number */
export function midi(name) {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
  return SEMITONES[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12;
}

export const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

/** The three notes of a chord such as "Em", from low to high. */
export function chordNotes(name) {
  const root = 48 + SEMITONES[name[0]];
  return [root, root + (name.endsWith('m') ? 3 : 4), root + 7];
}

function parse({ beatsPerBar, melody, chords }) {
  const notes = [];
  const bars = melody.split('|').map((bar) => bar.trim().split(/\s+/));
  bars.forEach((bar, index) => {
    let beat = index * beatsPerBar;
    for (const token of bar) {
      const [name, length = '1'] = token.split(':');
      const beats = Number(length);
      if (name !== '-') notes.push({ beat, beats, note: midi(name) });
      beat += beats;
    }
    if (Math.abs(beat - (index + 1) * beatsPerBar) > 1e-9) {
      throw new Error(`Bar ${index + 1} does not add up: ${bar.join(' ')}`);
    }
  });
  const chordList = chords.split(' ');
  if (chordList.length !== bars.length) throw new Error('One chord is needed for each bar');
  return { beatsPerBar, notes, chords: chordList, beats: bars.length * beatsPerBar };
}

export const SONGS = Object.fromEntries(Object.entries(SOURCES).map(([k, v]) => [k, parse(v)]));
