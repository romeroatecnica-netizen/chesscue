import {LangCode} from '../config/site';

export type PuzzleCategory = 'tactics' | 'strategy' | 'endgames' | 'opening';
export type FilterCategory = 'all' | PuzzleCategory | 'mistakes';
export type PuzzleDifficulty = 'club' | 'open' | 'master';

export interface LocalizedPuzzleText {
  title: string;
  motif: string;
  hint1: string;
  hint2: string;
  explanation: string;
}

export interface ChessPuzzle {
  id: string;
  category: PuzzleCategory;
  difficulty: PuzzleDifficulty;
  fen: string;
  solution: string[]; // UCI moves: [userMove1] or [userMove1, oppReply1, userMove2, ...]
  hint1Square: string;
  hint2Square: string;
  text: Record<LangCode, LocalizedPuzzleText>;
}
