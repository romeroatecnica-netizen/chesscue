import {TACTICS_AND_STRATEGY_PUZZLES} from './puzzlesTacticsStrategy';
import {ENDGAMES_AND_OPENING_PUZZLES} from './puzzlesEndgamesOpening';
import {ChessPuzzle, FilterCategory, PuzzleDifficulty} from './puzzleTypes';

export * from './puzzleTypes';

export const PUZZLE_BANK: ChessPuzzle[] = [
  ...TACTICS_AND_STRATEGY_PUZZLES,
  ...ENDGAMES_AND_OPENING_PUZZLES,
];

const PUZZLE_MAP = new Map<string, ChessPuzzle>(PUZZLE_BANK.map((p) => [p.id, p]));

export function getPuzzleById(id: string): ChessPuzzle | undefined {
  return PUZZLE_MAP.get(id);
}

export function getPuzzlesByIds(ids: string[]): ChessPuzzle[] {
  return ids.map((id) => PUZZLE_MAP.get(id)).filter((p): p is ChessPuzzle => Boolean(p));
}

function shuffleWithSeed<T>(items: T[], seedStr: string): T[] {
  const arr = items.slice();
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function selectRoundPuzzles(
  category: FilterCategory,
  difficulty: PuzzleDifficulty,
  count: number,
  mistakeIds: string[],
  seedStr: string
): ChessPuzzle[] {
  let pool: ChessPuzzle[] = [];

  if (category === 'mistakes') {
    const uniqueMistakeIds = Array.from(new Set(mistakeIds));
    pool = getPuzzlesByIds(uniqueMistakeIds);
    if (pool.length === 0) {
      pool = PUZZLE_BANK.filter((p) => p.difficulty === difficulty);
    }
  } else if (category === 'all') {
    pool = PUZZLE_BANK.filter((p) => p.difficulty === difficulty);
  } else {
    pool = PUZZLE_BANK.filter((p) => p.category === category && p.difficulty === difficulty);
  }

  const primary = shuffleWithSeed(pool, seedStr);
  if (primary.length >= count) {
    return primary.slice(0, count);
  }

  // Fill remaining slots from same category across adjacent difficulties (if single-category has fewer than `count` in that tier)
  const fallbackPool =
    category === 'mistakes'
      ? PUZZLE_BANK
      : category === 'all'
        ? PUZZLE_BANK
        : PUZZLE_BANK.filter((p) => p.category === category);

  const usedIds = new Set(primary.map((p) => p.id));
  const extras = shuffleWithSeed(
    fallbackPool.filter((p) => !usedIds.has(p.id)),
    `${seedStr}_extra`
  );

  const combined = [...primary, ...extras];
  if (combined.length >= count) {
    return combined.slice(0, count);
  }

  const allExtras = shuffleWithSeed(
    PUZZLE_BANK.filter((p) => !new Set(combined.map((c) => c.id)).has(p.id)),
    `${seedStr}_all`
  );
  return [...combined, ...allExtras].slice(0, count);
}
