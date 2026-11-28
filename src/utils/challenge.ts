import {LangCode, isSupportedLang} from '../config/site';
import {FilterCategory, PuzzleDifficulty} from '../chess/puzzleTypes';

export interface ChallengePayload {
  v: 1;
  id: string;
  cat: FilterCategory;
  diff: PuzzleDifficulty;
  n: number;
  pids: string[];
  lang: LangCode;
  name: string;
  score: number | null;
  hits: number;
  streak: number;
  sec: number;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeChallengePayload(payload: ChallengePayload): string {
  const compact = {
    v: 1,
    id: payload.id,
    cat: payload.cat,
    diff: payload.diff,
    n: payload.n,
    pids: payload.pids,
    lang: payload.lang,
    name: payload.name.slice(0, 24),
    score: payload.score,
    hits: payload.hits,
    streak: payload.streak,
    sec: payload.sec,
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeChallengeFromHash(hashStr: string): ChallengePayload | null {
  if (!hashStr) return null;
  const clean = hashStr.startsWith('#') ? hashStr.slice(1) : hashStr;
  if (!clean.startsWith('c=')) return null;
  const encoded = clean.slice(2).split('&')[0];
  if (!encoded || encoded.length > 4096) return null;

  try {
    const json = JSON.parse(fromBase64Url(encoded)) as Record<string, unknown>;
    if (!json || json.v !== 1 || !Array.isArray(json.pids) || json.pids.length === 0) {
      return null;
    }

    const validCats: FilterCategory[] = ['all', 'tactics', 'strategy', 'endgames', 'opening', 'mistakes'];
    const validDiffs: PuzzleDifficulty[] = ['club', 'open', 'master'];

    const cat = validCats.includes(json.cat as FilterCategory) ? (json.cat as FilterCategory) : 'all';
    const diff = validDiffs.includes(json.diff as PuzzleDifficulty) ? (json.diff as PuzzleDifficulty) : 'club';
    const pids = json.pids.filter((x): x is string => typeof x === 'string').slice(0, 12);
    if (pids.length === 0) return null;

    const lang = isSupportedLang(json.lang as string) ? (json.lang as LangCode) : 'en';

    return {
      v: 1,
      id: typeof json.id === 'string' ? json.id.slice(0, 20) : 'cc',
      cat,
      diff,
      n: typeof json.n === 'number' ? Math.max(1, Math.min(12, Math.round(json.n))) : pids.length,
      pids,
      lang,
      name: typeof json.name === 'string' && json.name.trim() ? json.name.trim().slice(0, 24) : 'Player',
      score: typeof json.score === 'number' && Number.isFinite(json.score) ? Math.max(0, Math.round(json.score)) : null,
      hits: typeof json.hits === 'number' && Number.isFinite(json.hits) ? Math.max(0, Math.round(json.hits)) : 0,
      streak: typeof json.streak === 'number' && Number.isFinite(json.streak) ? Math.max(0, Math.round(json.streak)) : 0,
      sec: typeof json.sec === 'number' && Number.isFinite(json.sec) ? Math.max(0, Math.round(json.sec)) : 0,
    };
  } catch {
    return null;
  }
}

export function buildChallengeShareUrl(payload: ChallengePayload): string {
  const encoded = encodeChallengePayload(payload);
  if (typeof window === 'undefined') {
    return `https://chesscue.bastelar.com/#c=${encoded}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  const langParam = payload.lang !== 'en' ? `?lang=${payload.lang}` : '';
  return `${base}${langParam}#c=${encoded}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}
