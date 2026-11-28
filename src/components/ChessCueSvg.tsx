import React from 'react';
import {ChessPosition, evaluateMaterial} from '../chess/engine';
import {TranslationBundle} from '../i18n/types';

interface ChessCueSvgProps {
  position: ChessPosition;
  puzzleIndex: number;
  totalPuzzles: number;
  currentScore: number;
  elapsedSeconds: number;
  challengerScore: number | null;
  challengerSeconds: number | null;
  puzzleStep: number;
  puzzleTotalSteps: number;
  t: TranslationBundle;
}

export const ChessCueSvg: React.FC<ChessCueSvgProps> = ({
  position,
  puzzleIndex,
  totalPuzzles,
  currentScore,
  elapsedSeconds,
  challengerScore,
  challengerSeconds,
  puzzleStep,
  puzzleTotalSteps,
  t,
}) => {
  const mat = evaluateMaterial(position);
  const diff = mat.diffForSideToMove;
  const matText = diff === 0 ? t.svg.evenLabel : diff > 0 ? `+${diff}` : `${diff}`;
  const clampedDiff = Math.max(-10, Math.min(10, diff));
  const barRatio = 0.5 + clampedDiff * 0.04; // 0.1 .. 0.9

  const targetScore = challengerScore !== null ? challengerScore : totalPuzzles * 140;
  const maxBar = Math.max(targetScore, currentScore, 200);
  const myWidth = Math.min(100, Math.round((currentScore / maxBar) * 100));
  const rivalWidth = Math.min(100, Math.round((targetScore / maxBar) * 100));

  const roundPct = totalPuzzles > 0 ? Math.round(((puzzleIndex + (puzzleStep >= puzzleTotalSteps ? 1 : 0)) / totalPuzzles) * 100) : 0;

  return (
    <div className="border border-slate-200 rounded-lg bg-white p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-semibold text-slate-700">{t.svg.diagramTitle}</span>
        <span className="text-xs font-mono-tabular text-slate-500">
          {t.svg.materialLabel}: <strong className="text-slate-900">{matText}</strong>
        </span>
      </div>

      <svg
        viewBox="0 0 360 112"
        className="w-full h-auto block"
        role="img"
        aria-label={t.svg.diagramTitle}
      >
        {/* Background frame */}
        <rect x="0.5" y="0.5" width="359" height="111" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />

        {/* 1. Material Balance Gauge */}
        <text x="14" y="21" fontSize="10" fontWeight="600" fill="#475569">
          {t.svg.materialLabel}
        </text>
        <rect x="96" y="13" width="184" height="10" rx="5" fill="#E2E8F0" />
        <rect
          x="96"
          y="13"
          width={Math.max(12, Math.round(184 * barRatio))}
          height="10"
          rx="5"
          fill={diff >= 0 ? '#1E40AF' : '#D97706'}
        />
        <line x1="188" y1="10" x2="188" y2="26" stroke="#64748B" strokeWidth="1.5" />
        <text x="346" y="21" textAnchor="end" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
          {matText}
        </text>

        {/* Divider */}
        <line x1="14" y1="36" x2="346" y2="36" stroke="#E2E8F0" strokeWidth="1" />

        {/* 2. Round Progress Nodes */}
        <text x="14" y="54" fontSize="10" fontWeight="600" fill="#475569">
          {t.svg.roundProgress}
        </text>
        {Array.from({length: totalPuzzles}).map((_, idx) => {
          const stepWidth = 184 / Math.max(1, totalPuzzles);
          const cx = 96 + idx * stepWidth + stepWidth / 2;
          const done = idx < puzzleIndex || (idx === puzzleIndex && puzzleStep >= puzzleTotalSteps);
          const active = idx === puzzleIndex && puzzleStep < puzzleTotalSteps;
          return (
            <g key={idx}>
              {idx > 0 && (
                <line
                  x1={cx - stepWidth}
                  y1="50"
                  x2={cx}
                  y2="50"
                  stroke={done || active ? '#1E40AF' : '#CBD5E1'}
                  strokeWidth="2"
                />
              )}
              <circle
                cx={cx}
                cy="50"
                r={active ? 5.5 : 4.5}
                fill={done ? '#059669' : active ? '#1E40AF' : '#FFFFFF'}
                stroke={done ? '#059669' : active ? '#1E40AF' : '#94A3B8'}
                strokeWidth="1.8"
              />
            </g>
          );
        })}
        <text x="346" y="54" textAnchor="end" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
          {roundPct}%
        </text>

        {/* Divider */}
        <line x1="14" y1="67" x2="346" y2="67" stroke="#E2E8F0" strokeWidth="1" />

        {/* 3. Duel / Par Comparison Bars */}
        <text x="14" y="83" fontSize="10" fontWeight="600" fill="#1E40AF">
          {t.svg.youLabel}
        </text>
        <rect x="96" y="75" width="184" height="8" rx="4" fill="#E2E8F0" />
        <rect x="96" y="75" width={Math.max(4, Math.round((184 * myWidth) / 100))} height="8" rx="4" fill="#059669" />
        <text x="346" y="83" textAnchor="end" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F172A">
          {currentScore} {t.hud.ptsUnit} · {elapsedSeconds}s
        </text>

        <text x="14" y="101" fontSize="10" fontWeight="600" fill="#B45309">
          {challengerScore !== null ? t.svg.rivalLabel : t.svg.parLabel}
        </text>
        <rect x="96" y="93" width="184" height="8" rx="4" fill="#E2E8F0" />
        <rect x="96" y="93" width={Math.max(4, Math.round((184 * rivalWidth) / 100))} height="8" rx="4" fill="#D97706" />
        <text x="346" y="101" textAnchor="end" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace" fill="#475569">
          {targetScore} {t.hud.ptsUnit}
          {challengerSeconds !== null ? ` · ${challengerSeconds}s` : ''}
        </text>
      </svg>
    </div>
  );
};
