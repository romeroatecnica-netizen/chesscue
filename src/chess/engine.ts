export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  color: Color;
  type: PieceType;
}

export interface ChessPosition {
  board: (Piece | null)[]; // 64 squares: index 0 = a8, index 7 = h8, index 56 = a1, index 63 = h1
  turn: Color;
  castling: {
    wK: boolean;
    wQ: boolean;
    bK: boolean;
    bQ: boolean;
  };
  epSquare: number | null;
  halfmove: number;
  fullmove: number;
}

export interface LegalMove {
  from: number;
  to: number;
  uci: string;
  piece: Piece;
  captured: Piece | null;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q' | 'k' | 'q';
  san?: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function indexToSquare(idx: number): string {
  const file = idx % 8;
  const rank = 8 - Math.floor(idx / 8);
  return `${FILES[file]}${rank}`;
}

export function squareToIndex(sq: string): number {
  if (sq.length !== 2) return -1;
  const file = FILES.indexOf(sq[0]);
  const rank = parseInt(sq[1], 10);
  if (file < 0 || Number.isNaN(rank) || rank < 1 || rank > 8) return -1;
  return (8 - rank) * 8 + file;
}

export function parseFen(fen: string): ChessPosition {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] || '';
  const turn: Color = parts[1] === 'b' ? 'b' : 'w';
  const castlingStr = parts[2] || '-';
  const epStr = parts[3] || '-';
  const halfmove = parseInt(parts[4] || '0', 10) || 0;
  const fullmove = parseInt(parts[5] || '1', 10) || 1;

  const board: (Piece | null)[] = new Array(64).fill(null);
  const rows = placement.split('/');
  if (rows.length !== 8) {
    throw new Error(`Invalid FEN rank count: ${fen}`);
  }

  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += parseInt(ch, 10);
      } else {
        const lower = ch.toLowerCase();
        if (!'pnbrqk'.includes(lower)) {
          throw new Error(`Invalid FEN piece char "${ch}" in ${fen}`);
        }
        const color: Color = ch === ch.toUpperCase() ? 'w' : 'b';
        board[r * 8 + f] = {color, type: lower as PieceType};
        f += 1;
      }
    }
    if (f !== 8) {
      throw new Error(`Invalid FEN rank width in row ${r}: ${fen}`);
    }
  }

  const epSquare = epStr !== '-' ? squareToIndex(epStr) : null;

  return {
    board,
    turn,
    castling: {
      wK: castlingStr.includes('K'),
      wQ: castlingStr.includes('Q'),
      bK: castlingStr.includes('k'),
      bQ: castlingStr.includes('q'),
    },
    epSquare: epSquare !== null && epSquare >= 0 ? epSquare : null,
    halfmove,
    fullmove,
  };
}

export function serializeFen(pos: ChessPosition): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = pos.board[r * 8 + f];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }
  let castling = '';
  if (pos.castling.wK) castling += 'K';
  if (pos.castling.wQ) castling += 'Q';
  if (pos.castling.bK) castling += 'k';
  if (pos.castling.bQ) castling += 'q';
  if (!castling) castling = '-';

  const ep = pos.epSquare !== null ? indexToSquare(pos.epSquare) : '-';
  return `${rows.join('/')} ${pos.turn} ${castling} ${ep} ${pos.halfmove} ${pos.fullmove}`;
}

export function findKingIndex(board: (Piece | null)[], color: Color): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.color === color && p.type === 'k') return i;
  }
  return -1;
}

export function isSquareAttacked(board: (Piece | null)[], sq: number, byColor: Color): boolean {
  const r = Math.floor(sq / 8);
  const f = sq % 8;

  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // white pawns attack upward (smaller row index), so check row + 1
  const pawnRow = r + pawnDir;
  if (pawnRow >= 0 && pawnRow < 8) {
    for (const df of [-1, 1]) {
      const pf = f + df;
      if (pf >= 0 && pf < 8) {
        const p = board[pawnRow * 8 + pf];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, df] of knightOffsets) {
    const nr = r + dr;
    const nf = f + df;
    if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
      const p = board[nr * 8 + nf];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let df = -1; df <= 1; df++) {
      if (dr === 0 && df === 0) continue;
      const kr = r + dr;
      const kf = f + df;
      if (kr >= 0 && kr < 8 && kf >= 0 && kf < 8) {
        const p = board[kr * 8 + kf];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonals (Rook / Queen)
  const ortho = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, df] of ortho) {
    let cr = r + dr;
    let cf = f + df;
    while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
      const p = board[cr * 8 + cf];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      cr += dr;
      cf += df;
    }
  }

  // Diagonals (Bishop / Queen)
  const diag = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, df] of diag) {
    let cr = r + dr;
    let cf = f + df;
    while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
      const p = board[cr * 8 + cf];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      cr += dr;
      cf += df;
    }
  }

  return false;
}

export function isInCheck(pos: ChessPosition, color: Color = pos.turn): boolean {
  const kIdx = findKingIndex(pos.board, color);
  if (kIdx < 0) return false;
  return isSquareAttacked(pos.board, kIdx, color === 'w' ? 'b' : 'w');
}

function generatePseudoLegalMoves(pos: ChessPosition): LegalMove[] {
  const moves: LegalMove[] = [];
  const us = pos.turn;
  const them: Color = us === 'w' ? 'b' : 'w';

  for (let from = 0; from < 64; from++) {
    const piece = pos.board[from];
    if (!piece || piece.color !== us) continue;

    const r = Math.floor(from / 8);
    const f = from % 8;
    const fromSq = indexToSquare(from);

    if (piece.type === 'p') {
      const dir = us === 'w' ? -1 : 1;
      const startRow = us === 'w' ? 6 : 1;
      const promoRow = us === 'w' ? 0 : 7;

      const oneStep = (r + dir) * 8 + f;
      if (r + dir >= 0 && r + dir < 8 && !pos.board[oneStep]) {
        const toSq = indexToSquare(oneStep);
        if (r + dir === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({from, to: oneStep, uci: `${fromSq}${toSq}${promo}`, piece, captured: null, promotion: promo});
          }
        } else {
          moves.push({from, to: oneStep, uci: `${fromSq}${toSq}`, piece, captured: null});
          const twoStep = (r + dir * 2) * 8 + f;
          if (r === startRow && !pos.board[twoStep]) {
            moves.push({from, to: twoStep, uci: `${fromSq}${indexToSquare(twoStep)}`, piece, captured: null});
          }
        }
      }

      for (const df of [-1, 1]) {
        const cf = f + df;
        const cr = r + dir;
        if (cf < 0 || cf >= 8 || cr < 0 || cr >= 8) continue;
        const to = cr * 8 + cf;
        const target = pos.board[to];
        const toSq = indexToSquare(to);

        if (target && target.color === them) {
          if (cr === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
              moves.push({from, to, uci: `${fromSq}${toSq}${promo}`, piece, captured: target, promotion: promo});
            }
          } else {
            moves.push({from, to, uci: `${fromSq}${toSq}`, piece, captured: target});
          }
        } else if (pos.epSquare === to) {
          const epCapIdx = r * 8 + cf;
          const epTarget = pos.board[epCapIdx];
          if (epTarget && epTarget.color === them && epTarget.type === 'p') {
            moves.push({from, to, uci: `${fromSq}${toSq}`, piece, captured: epTarget, isEnPassant: true});
          }
        }
      }
    } else if (piece.type === 'n') {
      const offsets = [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ];
      for (const [dr, df] of offsets) {
        const nr = r + dr;
        const nf = f + df;
        if (nr < 0 || nr >= 8 || nf < 0 || nf >= 8) continue;
        const to = nr * 8 + nf;
        const target = pos.board[to];
        if (!target || target.color === them) {
          moves.push({from, to, uci: `${fromSq}${indexToSquare(to)}`, piece, captured: target});
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs: number[][] = [];
      if (piece.type === 'b' || piece.type === 'q') {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (piece.type === 'r' || piece.type === 'q') {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }
      for (const [dr, df] of dirs) {
        let cr = r + dr;
        let cf = f + df;
        while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
          const to = cr * 8 + cf;
          const target = pos.board[to];
          if (!target) {
            moves.push({from, to, uci: `${fromSq}${indexToSquare(to)}`, piece, captured: null});
          } else {
            if (target.color === them) {
              moves.push({from, to, uci: `${fromSq}${indexToSquare(to)}`, piece, captured: target});
            }
            break;
          }
          cr += dr;
          cf += df;
        }
      }
    } else if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let df = -1; df <= 1; df++) {
          if (dr === 0 && df === 0) continue;
          const nr = r + dr;
          const nf = f + df;
          if (nr < 0 || nr >= 8 || nf < 0 || nf >= 8) continue;
          const to = nr * 8 + nf;
          const target = pos.board[to];
          if (!target || target.color === them) {
            moves.push({from, to, uci: `${fromSq}${indexToSquare(to)}`, piece, captured: target});
          }
        }
      }

      // Castling
      if (us === 'w' && from === 60) {
        if (
          pos.castling.wK &&
          !pos.board[61] &&
          !pos.board[62] &&
          pos.board[63]?.color === 'w' &&
          pos.board[63]?.type === 'r' &&
          !isSquareAttacked(pos.board, 60, 'b') &&
          !isSquareAttacked(pos.board, 61, 'b') &&
          !isSquareAttacked(pos.board, 62, 'b')
        ) {
          moves.push({from: 60, to: 62, uci: 'e1g1', piece, captured: null, isCastle: 'K'});
        }
        if (
          pos.castling.wQ &&
          !pos.board[59] &&
          !pos.board[58] &&
          !pos.board[57] &&
          pos.board[56]?.color === 'w' &&
          pos.board[56]?.type === 'r' &&
          !isSquareAttacked(pos.board, 60, 'b') &&
          !isSquareAttacked(pos.board, 59, 'b') &&
          !isSquareAttacked(pos.board, 58, 'b')
        ) {
          moves.push({from: 60, to: 58, uci: 'e1c1', piece, captured: null, isCastle: 'Q'});
        }
      } else if (us === 'b' && from === 4) {
        if (
          pos.castling.bK &&
          !pos.board[5] &&
          !pos.board[6] &&
          pos.board[7]?.color === 'b' &&
          pos.board[7]?.type === 'r' &&
          !isSquareAttacked(pos.board, 4, 'w') &&
          !isSquareAttacked(pos.board, 5, 'w') &&
          !isSquareAttacked(pos.board, 6, 'w')
        ) {
          moves.push({from: 4, to: 6, uci: 'e8g8', piece, captured: null, isCastle: 'k'});
        }
        if (
          pos.castling.bQ &&
          !pos.board[3] &&
          !pos.board[2] &&
          !pos.board[1] &&
          pos.board[0]?.color === 'b' &&
          pos.board[0]?.type === 'r' &&
          !isSquareAttacked(pos.board, 4, 'w') &&
          !isSquareAttacked(pos.board, 3, 'w') &&
          !isSquareAttacked(pos.board, 2, 'w')
        ) {
          moves.push({from: 4, to: 2, uci: 'e8c8', piece, captured: null, isCastle: 'q'});
        }
      }
    }
  }

  return moves;
}

export function applyMove(pos: ChessPosition, move: LegalMove): ChessPosition {
  const nextBoard = pos.board.slice();
  const nextCastling = {...pos.castling};
  const us = pos.turn;
  const them: Color = us === 'w' ? 'b' : 'w';

  nextBoard[move.from] = null;
  if (move.isEnPassant) {
    const capRow = Math.floor(move.from / 8);
    const capFile = move.to % 8;
    nextBoard[capRow * 8 + capFile] = null;
  }

  nextBoard[move.to] = move.promotion
    ? {color: us, type: move.promotion}
    : move.piece;

  if (move.isCastle === 'K') {
    nextBoard[61] = nextBoard[63];
    nextBoard[63] = null;
  } else if (move.isCastle === 'Q') {
    nextBoard[59] = nextBoard[56];
    nextBoard[56] = null;
  } else if (move.isCastle === 'k') {
    nextBoard[5] = nextBoard[7];
    nextBoard[7] = null;
  } else if (move.isCastle === 'q') {
    nextBoard[3] = nextBoard[0];
    nextBoard[0] = null;
  }

  if (move.piece.type === 'k') {
    if (us === 'w') {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (move.from === 63 || move.to === 63) nextCastling.wK = false;
  if (move.from === 56 || move.to === 56) nextCastling.wQ = false;
  if (move.from === 7 || move.to === 7) nextCastling.bK = false;
  if (move.from === 0 || move.to === 0) nextCastling.bQ = false;

  let epSquare: number | null = null;
  if (move.piece.type === 'p' && Math.abs(Math.floor(move.to / 8) - Math.floor(move.from / 8)) === 2) {
    epSquare = (move.from + move.to) / 2;
  }

  return {
    board: nextBoard,
    turn: them,
    castling: nextCastling,
    epSquare,
    halfmove: move.piece.type === 'p' || move.captured ? 0 : pos.halfmove + 1,
    fullmove: us === 'b' ? pos.fullmove + 1 : pos.fullmove,
  };
}

export function getLegalMoves(pos: ChessPosition): LegalMove[] {
  const pseudo = generatePseudoLegalMoves(pos);
  const us = pos.turn;
  const legal: LegalMove[] = [];

  for (const move of pseudo) {
    const nextPos = applyMove(pos, move);
    if (!isInCheck(nextPos, us)) {
      legal.push(move);
    }
  }
  return legal;
}

export function formatSan(pos: ChessPosition, move: LegalMove, allLegal?: LegalMove[]): string {
  if (move.isCastle === 'K' || move.isCastle === 'k') {
    const nextPos = applyMove(pos, move);
    const suffix = getCheckSuffix(nextPos);
    return `O-O${suffix}`;
  }
  if (move.isCastle === 'Q' || move.isCastle === 'q') {
    const nextPos = applyMove(pos, move);
    const suffix = getCheckSuffix(nextPos);
    return `O-O-O${suffix}`;
  }

  const legal = allLegal ?? getLegalMoves(pos);
  const fromSq = indexToSquare(move.from);
  const toSq = indexToSquare(move.to);
  const pieceLetter = move.piece.type === 'p' ? '' : move.piece.type.toUpperCase();

  let disambig = '';
  if (move.piece.type !== 'p') {
    const rivals = legal.filter(
      (m) => m.to === move.to && m.from !== move.from && m.piece.type === move.piece.type
    );
    if (rivals.length > 0) {
      const sameFile = rivals.some((m) => m.from % 8 === move.from % 8);
      const sameRank = rivals.some((m) => Math.floor(m.from / 8) === Math.floor(move.from / 8));
      if (!sameFile) {
        disambig = fromSq[0];
      } else if (!sameRank) {
        disambig = fromSq[1];
      } else {
        disambig = fromSq;
      }
    }
  } else if (move.captured) {
    disambig = fromSq[0];
  }

  const captureMark = move.captured ? 'x' : '';
  const promoMark = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
  const nextPos = applyMove(pos, move);
  const checkSuffix = getCheckSuffix(nextPos);

  return `${pieceLetter}${disambig}${captureMark}${toSq}${promoMark}${checkSuffix}`;
}

function getCheckSuffix(nextPos: ChessPosition): string {
  if (!isInCheck(nextPos, nextPos.turn)) return '';
  const replies = getLegalMoves(nextPos);
  return replies.length === 0 ? '#' : '+';
}

export function evaluateMaterial(pos: ChessPosition): {white: number; black: number; diffForSideToMove: number} {
  const values: Record<PieceType, number> = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 0};
  let white = 0;
  let black = 0;
  for (const p of pos.board) {
    if (!p) continue;
    if (p.color === 'w') white += values[p.type];
    else black += values[p.type];
  }
  const diffForSideToMove = pos.turn === 'w' ? white - black : black - white;
  return {white, black, diffForSideToMove};
}

export function formatSolutionLine(fen: string, uciMoves: string[]): string[] {
  let current = parseFen(fen);
  const sans: string[] = [];
  for (const uci of uciMoves) {
    const legal = getLegalMoves(current);
    const match = legal.find((m) => m.uci === uci);
    if (!match) break;
    sans.push(formatSan(current, match, legal));
    current = applyMove(current, match);
  }
  return sans;
}
