import React from 'react';
import {ChessPuzzle} from '../chess/puzzleTypes';
import {formatSolutionLine} from '../chess/engine';
import {LangCode} from '../config/site';
import {TranslationBundle} from '../i18n/types';

interface PrintSummaryProps {
  puzzles: ChessPuzzle[];
  lang: LangCode;
  t: TranslationBundle;
  score: number;
  hits: number;
  streak: number;
  elapsedSeconds: number;
  notes: string;
}

export const PrintSummary: React.FC<PrintSummaryProps> = ({
  puzzles,
  lang,
  t,
  score,
  hits,
  streak,
  elapsedSeconds,
  notes,
}) => {
  return (
    <section className="print-only text-slate-900">
      <header className="border-b-2 border-slate-900 pb-3 mb-4 flex items-baseline justify-between">
        <div>
          <h1 className="text-xl font-bold">{t.print.reportTitle}</h1>
          <p className="text-xs text-slate-600">chesscue.bastelar.com</p>
        </div>
        <div className="text-xs text-slate-600 font-mono-tabular">
          {t.print.generatedOn}: {new Date().toISOString().slice(0, 10)}
        </div>
      </header>

      <div className="grid grid-cols-4 gap-3 border border-slate-300 rounded p-3 mb-5 text-sm font-mono-tabular">
        <div>
          <div className="text-xs text-slate-500">{t.hud.scoreLabel}</div>
          <div className="font-bold">{score} {t.hud.ptsUnit}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{t.hud.hitsLabel}</div>
          <div className="font-bold">{hits} / {puzzles.length}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{t.hud.streakLabel}</div>
          <div className="font-bold">{streak}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{t.hud.timeLabel}</div>
          <div className="font-bold">{elapsedSeconds} {t.hud.secUnit}</div>
        </div>
      </div>

      {notes.trim() && (
        <div className="border border-slate-300 rounded p-3 mb-5">
          <h2 className="text-xs font-bold uppercase text-slate-600 mb-1">{t.storage.notesLabel}</h2>
          <p className="text-xs whitespace-pre-wrap">{notes}</p>
        </div>
      )}

      <div className="space-y-3">
        {puzzles.map((p, idx) => {
          const pText = p.text[lang] ?? p.text.en;
          const sanLine = formatSolutionLine(p.fen, p.solution).join(' ');
          return (
            <div key={p.id} className="border border-slate-300 rounded p-3 break-inside-avoid">
              <div className="flex items-baseline justify-between gap-2">
                <strong className="text-sm">
                  {idx + 1}. {pText.title} ({t.categories[p.category]} · {t.difficulties[p.difficulty]})
                </strong>
                <span className="text-xs font-mono-tabular text-slate-600">{pText.motif}</span>
              </div>
              <div className="text-[11px] font-mono-tabular text-slate-500 mt-1 break-all">
                FEN: {p.fen}
              </div>
              <div className="text-xs mt-1.5">
                <strong>{t.print.solutionLabel}:</strong>{' '}
                <span className="font-mono-tabular font-semibold">{sanLine}</span>
              </div>
              <p className="text-xs text-slate-700 mt-1">{pText.explanation}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
