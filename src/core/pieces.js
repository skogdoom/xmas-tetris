export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

const SPAWN_SHAPES = {
  I: ['....', '####', '....', '....'],
  O: ['.##.', '.##.', '....', '....'],
  T: ['.#.', '###', '...'],
  S: ['.##', '##.', '...'],
  Z: ['##.', '.##', '...'],
  J: ['#..', '###', '...'],
  L: ['..#', '###', '...'],
};

function toCells(rows) {
  return rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y]] : [])));
}

function rotations(type) {
  const rows = SPAWN_SHAPES[type];
  const size = rows.length;
  const states = [toCells(rows)];
  for (let i = 1; i < 4; i++) {
    states.push(type === 'O' ? states[0] : states[i - 1].map(([x, y]) => [size - 1 - y, x]));
  }
  return states;
}

/** SHAPES[type][rotation] is a list of [x, y] cells, y pointing down. */
export const SHAPES = Object.fromEntries(PIECE_TYPES.map((t) => [t, rotations(t)]));

// Standard SRS wall kicks, keyed by "from>to". Here y points UP, as in the
// published tables, so callers subtract it.
const A = [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]];
const B = [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]];
const C = [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]];
const D = [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]];
const KICKS = { '0>1': A, '2>1': A, '1>0': B, '1>2': B, '2>3': C, '0>3': C, '3>2': D, '3>0': D };

const IA = [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]];
const IB = [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]];
const IC = [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]];
const ID = [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]];
const I_KICKS = {
  '0>1': IA, '3>2': IA, '1>0': IB, '2>3': IB, '1>2': IC, '0>3': IC, '2>1': ID, '3>0': ID,
};

const NO_KICKS = [[0, 0]];

export function kicks(type, from, to) {
  if (type === 'O') return NO_KICKS;
  return (type === 'I' ? I_KICKS : KICKS)[`${from}>${to}`];
}
