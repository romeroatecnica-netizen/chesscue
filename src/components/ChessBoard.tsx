import React from 'react';
import {ChessPosition, Color, LegalMove, indexToSquare, isInCheck, findKingIndex} from '../chess/engine';
import {ChessPieceSvg} from './ChessPieces';

interface ChessBoardProps {
  position: ChessPosition;
  orientation: Color;
  legalMoves: LegalMove[];
  selectedSquare: number | null;
  lastMove: {from: number; to: number} | null;
  hint1SquareIdx: number | null;
  hint2SquareIdx: number | null;
  solved: boolean;
  disabled: boolean;
  onSquareClick: (idx: number) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  position,
  orientation,
  legalMoves,
  selectedSquare,
  lastMove,
  hint1SquareIdx,
  hint2SquareIdx,
  solved,
  disabled,
  onSquareClick,
}) => {
  const checkedKingIdx = isInCheck(position, position.turn)
    ? findKingIndex(position.board, position.turn)
    : -1;

  const legalTargets = new Map<number, LegalMove>();
  if (selectedSquare !== null) {
    for (const m of legalMoves) {
      if (m.from === selectedSquare && (!m.promotion || m.promotion === 'q')) {
        legalTargets.set(m.to, m);
      }
    }
  }

  // Render 64 squares in visual top-left to bottom-right order depending on orientation
  const visualIndices: number[] = [];
  for (let vr = 0; vr < 8; vr++) {
    for (let vf = 0; vf < 8; vf++) {
      const boardRow = orientation === 'w' ? vr : 7 - vr;
      const boardFile = orientation === 'w' ? vf : 7 - vf;
      visualIndices.push(boardRow * 8 + boardFile);
    }
  }

  return (
    <div
      dir="ltr"
      className="w-full max-w-[520px] mx-auto select-none"
      role="grid"
      aria-label="Interactive 8x8 Chessboard"
    >
      <div className="grid grid-cols-8 border-2 border-slate-800 rounded-lg overflow-hidden shadow-sm bg-slate-800">
        {visualIndices.map((sqIdx, visualPos) => {
          const r = Math.floor(sqIdx / 8);
          const f = sqIdx % 8;
          const isDark = (r + f) % 2 === 1;
          const piece = position.board[sqIdx];
          const isSelected = selectedSquare === sqIdx;
          const isLastMove = lastMove && (lastMove.from === sqIdx || lastMove.to === sqIdx);
          const legalTarget = legalTargets.get(sqIdx);
          const isCheckedKing = checkedKingIdx === sqIdx;
          const isHint1 = hint1SquareIdx === sqIdx && !solved;
          const isHint2 = hint2SquareIdx === sqIdx && !solved;

          const visualRow = Math.floor(visualPos / 8);
          const visualCol = visualPos % 8;
          const showRankLabel = visualCol === 0;
          const showFileLabel = visualRow === 7;
          const rankLabel = String(8 - r);
          const fileLabel = FILES[f];
          const sqName = indexToSquare(sqIdx);

          let bgClass = isDark ? 'bg-[#6F859E]' : 'bg-[#EEF2F6]';
          if (isLastMove) {
            bgClass = isDark ? 'bg-[#7A9072]' : 'bg-[#E9E6B8]';
          }
          if (isSelected) {
            bgClass = isDark ? 'bg-[#3B66B0]' : 'bg-[#BFDBFE]';
          }

          const pieceDesc = piece
            ? `${piece.color === 'w' ? 'White' : 'Black'} ${piece.type.toUpperCase()}`
            : 'empty';

          return (
            <button
              key={sqIdx}
              type="button"
              disabled={disabled}
              onClick={() => onSquareClick(sqIdx)}
              aria-label={`${sqName}, ${pieceDesc}${legalTarget ? ', legal move' : ''}`}
              className={`relative aspect-square flex items-center justify-center transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1E40AF] ${bgClass} ${
                disabled ? 'cursor-default' : 'cursor-pointer hover:brightness-[0.97]'
              }`}
            >
              {/* In-check king highlight */}
              {isCheckedKing && (
                <span
                  className="absolute inset-0 bg-radial from-red-600/60 via-red-500/30 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              )}

              {/* Hint 1 piece ring */}
              {isHint1 && (
                <span
                  className="absolute inset-[3px] rounded-md border-[3px] border-[#D97706] pointer-events-none"
                  aria-hidden="true"
                />
              )}

              {/* Hint 2 target ring */}
              {isHint2 && (
                <span
                  className="absolute inset-[4px] rounded-full border-[3px] border-dashed border-[#D97706] bg-[#D97706]/15 pointer-events-none"
                  aria-hidden="true"
                />
              )}

              {/* Solved last move emerald border */}
              {solved && lastMove?.to === sqIdx && (
                <span
                  className="absolute inset-[2px] rounded-sm border-[3px] border-[#059669] pointer-events-none"
                  aria-hidden="true"
                />
              )}

              {/* Rank coordinate */}
              {showRankLabel && (
                <span
                  className={`absolute top-0.5 left-1 text-[10px] font-mono-tabular font-semibold leading-none pointer-events-none ${
                    isDark ? 'text-slate-100/85' : 'text-slate-600'
                  }`}
                >
                  {rankLabel}
                </span>
              )}

              {/* File coordinate */}
              {showFileLabel && (
                <span
                  className={`absolute bottom-0.5 right-1 text-[10px] font-mono-tabular font-semibold leading-none pointer-events-none ${
                    isDark ? 'text-slate-100/85' : 'text-slate-600'
                  }`}
                >
                  {fileLabel}
                </span>
              )}

              {/* Chess piece */}
              {piece && <ChessPieceSvg color={piece.color} type={piece.type} />}

              {/* Legal move indicator */}
              {legalTarget && !piece && (
                <span
                  className="w-[26%] h-[26%] rounded-full bg-[#1E40AF]/45 pointer-events-none"
                  aria-hidden="true"
                />
              )}
              {legalTarget && piece && (
                <span
                  className="absolute inset-[5%] rounded-full border-[4px] border-[#1E40AF]/60 pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
