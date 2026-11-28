import {FilterCategory, PuzzleDifficulty} from '../chess/puzzleTypes';

export interface MistakeRecord {
  puzzleId: string;
  timestamp: string;
  lastWrongMove: string;
}

export interface DuelRecord {
  id: string;
  date: string;
  challengerName: string;
  category: FilterCategory;
  difficulty: PuzzleDifficulty;
  total: number;
  myScore: number;
  oppScore: number;
  myHits: number;
  oppHits: number;
  mySec: number;
  oppSec: number;
  result: 'win' | 'loss' | 'draw';
}

export interface ChessCueLocalState {
  version: 1;
  playerName: string;
  bestScore: number;
  maxStreak: number;
  totalSolved: number;
  soundEnabled: boolean;
  notes: string;
  mistakes: MistakeRecord[];
  duelHistory: DuelRecord[];
}

const STORAGE_KEY = 'chesscue_state_v1';

export const DEFAULT_LOCAL_STATE: ChessCueLocalState = {
  version: 1,
  playerName: '',
  bestScore: 0,
  maxStreak: 0,
  totalSolved: 0,
  soundEnabled: true,
  notes: '',
  mistakes: [],
  duelHistory: [],
};

export function loadLocalState(): ChessCueLocalState {
  if (typeof window === 'undefined') return {...DEFAULT_LOCAL_STATE};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {...DEFAULT_LOCAL_STATE};
    const parsed = JSON.parse(raw) as Partial<ChessCueLocalState>;
    return validateAndNormalizeState(parsed);
  } catch {
    return {...DEFAULT_LOCAL_STATE};
  }
}

export function saveLocalState(state: ChessCueLocalState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function validateAndNormalizeState(raw: unknown): ChessCueLocalState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid JSON structure');
  }
  const obj = raw as Record<string, unknown>;

  const mistakes: MistakeRecord[] = Array.isArray(obj.mistakes)
    ? obj.mistakes
        .filter((m): m is MistakeRecord => {
          if (!m || typeof m !== 'object') return false;
          const rec = m as Record<string, unknown>;
          return typeof rec.puzzleId === 'string' && typeof rec.timestamp === 'string';
        })
        .slice(0, 60)
        .map((m) => ({
          puzzleId: m.puzzleId,
          timestamp: m.timestamp,
          lastWrongMove: typeof m.lastWrongMove === 'string' ? m.lastWrongMove.slice(0, 12) : '',
        }))
    : [];

  const duelHistory: DuelRecord[] = Array.isArray(obj.duelHistory)
    ? obj.duelHistory
        .filter((d): d is DuelRecord => {
          if (!d || typeof d !== 'object') return false;
          const rec = d as Record<string, unknown>;
          return typeof rec.id === 'string' && typeof rec.myScore === 'number' && typeof rec.oppScore === 'number';
        })
        .slice(0, 40)
    : [];

  return {
    version: 1,
    playerName: typeof obj.playerName === 'string' ? obj.playerName.slice(0, 24) : '',
    bestScore: typeof obj.bestScore === 'number' && Number.isFinite(obj.bestScore) ? Math.max(0, Math.round(obj.bestScore)) : 0,
    maxStreak: typeof obj.maxStreak === 'number' && Number.isFinite(obj.maxStreak) ? Math.max(0, Math.round(obj.maxStreak)) : 0,
    totalSolved: typeof obj.totalSolved === 'number' && Number.isFinite(obj.totalSolved) ? Math.max(0, Math.round(obj.totalSolved)) : 0,
    soundEnabled: typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : true,
    notes: typeof obj.notes === 'string' ? obj.notes.slice(0, 2000) : '',
    mistakes,
    duelHistory,
  };
}

let audioCtx: AudioContext | null = null;

export function playChessSound(type: 'move' | 'capture' | 'success' | 'wrong', enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'move') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.075);
    } else if (type === 'capture') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.07);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // Ignore audio context blocks
  }
}
