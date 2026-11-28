import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Lightbulb,
  Printer,
  RotateCcw,
  Share2,
  SkipForward,
  Swords,
  Trash2,
  Trophy,
  Upload,
  Volume2,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import {
  ChessPosition,
  LegalMove,
  applyMove,
  formatSan,
  formatSolutionLine,
  getLegalMoves,
  isInCheck,
  parseFen,
  squareToIndex,
} from './chess/engine';
import {
  ChessPuzzle,
  FilterCategory,
  PuzzleDifficulty,
  getPuzzlesByIds,
  selectRoundPuzzles,
} from './chess/puzzles';
import {
  LangCode,
  SUPPORTED_LANGUAGES,
  detectInitialLanguage,
} from './config/site';
import {getTranslations, interpolate} from './i18n';
import {
  ChallengePayload,
  buildChallengeShareUrl,
  buildWhatsAppUrl,
  decodeChallengeFromHash,
} from './utils/challenge';
import {
  ChessCueLocalState,
  DuelRecord,
  loadLocalState,
  playChessSound,
  saveLocalState,
  validateAndNormalizeState,
} from './utils/storage';
import {ChessBoard} from './components/ChessBoard';
import {ChessCueSvg} from './components/ChessCueSvg';
import {SeoHeadSync} from './components/SeoHeadSync';
import {MediaNetSlot} from './components/MediaNetSlot';
import {AffiliateShowcase} from './components/AffiliateShowcase';
import {EditorialSeoSection} from './components/EditorialSeoSection';
import {PrintSummary} from './components/PrintSummary';

const BASE_POINTS: Record<PuzzleDifficulty, number> = {
  club: 100,
  open: 150,
  master: 220,
};

const ROUND_LENGTHS = [5, 6, 8] as const;

function randomSeed(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [lang, setLang] = useState<LangCode>(() => detectInitialLanguage());
  const t = useMemo(() => getTranslations(lang), [lang]);

  const [localState, setLocalState] = useState<ChessCueLocalState>(() => loadLocalState());

  // Check for incoming #c= challenge on mount
  const initialChallenge = useMemo(
    () => (typeof window !== 'undefined' ? decodeChallengeFromHash(window.location.hash) : null),
    []
  );

  const [incomingChallenge, setIncomingChallenge] = useState<ChallengePayload | null>(initialChallenge);
  const [category, setCategory] = useState<FilterCategory>(() =>
    initialChallenge ? initialChallenge.cat : 'all'
  );
  const [difficulty, setDifficulty] = useState<PuzzleDifficulty>(() =>
    initialChallenge ? initialChallenge.diff : 'club'
  );
  const [roundLength, setRoundLength] = useState<number>(() =>
    initialChallenge ? initialChallenge.n : 6
  );

  const [roundId, setRoundId] = useState<string>(() =>
    initialChallenge ? initialChallenge.id : randomSeed()
  );

  const [puzzles, setPuzzles] = useState<ChessPuzzle[]>(() => {
    if (initialChallenge) {
      const exact = getPuzzlesByIds(initialChallenge.pids);
      if (exact.length > 0) return exact;
    }
    return selectRoundPuzzles('all', 'club', 6, [], randomSeed());
  });

  // Active puzzle runtime state
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [position, setPosition] = useState<ChessPosition>(() => parseFen(puzzles[0].fen));
  const [solutionStep, setSolutionStep] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [lastMove, setLastMove] = useState<{from: number; to: number} | null>(null);
  const [opponentBusy, setOpponentBusy] = useState(false);

  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [hadWrongAttempt, setHadWrongAttempt] = useState(false);
  const [wrongBanner, setWrongBanner] = useState(false);
  const [puzzleSolved, setPuzzleSolved] = useState(false);
  const [puzzleStartSec, setPuzzleStartSec] = useState(0);

  // Round metrics
  const [score, setScore] = useState(0);
  const [cleanHits, setCleanHits] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestRoundStreak, setBestRoundStreak] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [roundComplete, setRoundComplete] = useState(false);

  // UI feedback states
  const [copiedLink, setCopiedLink] = useState(false);
  const [importStatus, setImportStatus] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const [mistakesEmptyNotice, setMistakesEmptyNotice] = useState(false);

  const replyTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const duelRecordedRef = useRef<string | null>(null);

  const currentPuzzle = puzzles[puzzleIndex] ?? puzzles[0];
  const initialPuzzlePos = useMemo(() => parseFen(currentPuzzle.fen), [currentPuzzle.fen]);
  const boardOrientation = initialPuzzlePos.turn;
  const legalMoves = useMemo(() => getLegalMoves(position), [position]);

  // Persist localState changes
  useEffect(() => {
    saveLocalState(localState);
  }, [localState]);

  // Round timer
  useEffect(() => {
    if (roundComplete) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [roundComplete, roundId]);

  // Cleanup opponent reply timeout on unmount
  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  // Listen for hash changes (if user pastes or clicks a #c= link while app is open)
  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeChallengeFromHash(window.location.hash);
      if (decoded) {
        const exact = getPuzzlesByIds(decoded.pids);
        if (exact.length > 0) {
          startLoadedRound(exact, decoded.cat, decoded.diff, decoded.id, decoded);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPuzzleIntoBoard = useCallback((puzzle: ChessPuzzle, currentElapsed: number) => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setPosition(parseFen(puzzle.fen));
    setSolutionStep(0);
    setSelectedSquare(null);
    setLastMove(null);
    setOpponentBusy(false);
    setHintLevel(0);
    setHadWrongAttempt(false);
    setWrongBanner(false);
    setPuzzleSolved(false);
    setPuzzleStartSec(currentElapsed);
  }, []);

  const startLoadedRound = useCallback(
    (
      nextPuzzles: ChessPuzzle[],
      nextCat: FilterCategory,
      nextDiff: PuzzleDifficulty,
      nextId: string,
      challenge: ChallengePayload | null
    ) => {
      setIncomingChallenge(challenge);
      setCategory(nextCat);
      setDifficulty(nextDiff);
      setRoundLength(nextPuzzles.length);
      setRoundId(nextId);
      setPuzzles(nextPuzzles);
      setPuzzleIndex(0);
      setScore(0);
      setCleanHits(0);
      setStreak(0);
      setBestRoundStreak(0);
      setElapsedSeconds(0);
      setRoundComplete(false);
      setCopiedLink(false);
      duelRecordedRef.current = null;
      loadPuzzleIntoBoard(nextPuzzles[0], 0);
    },
    [loadPuzzleIntoBoard]
  );

  const handleStartNewRound = useCallback(
    (
      overrideCat?: FilterCategory,
      overrideDiff?: PuzzleDifficulty,
      overrideLen?: number
    ) => {
      const cat = overrideCat ?? category;
      const diff = overrideDiff ?? difficulty;
      const len = overrideLen ?? roundLength;

      if (cat === 'mistakes' && localState.mistakes.length === 0) {
        setMistakesEmptyNotice(true);
      } else {
        setMistakesEmptyNotice(false);
      }

      if (typeof window !== 'undefined' && window.location.hash.startsWith('#c=')) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }

      const seed = randomSeed();
      const mistakeIds = localState.mistakes.map((m) => m.puzzleId);
      const nextPuzzles = selectRoundPuzzles(cat, diff, len, mistakeIds, seed);
      startLoadedRound(nextPuzzles, cat, diff, seed, null);
    },
    [category, difficulty, roundLength, localState.mistakes, startLoadedRound]
  );

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    try {
      localStorage.setItem('chesscue_lang_v1', nextLang);
    } catch {
      // Ignore
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextLang === 'en') {
        url.searchParams.delete('lang');
      } else {
        url.searchParams.set('lang', nextLang);
      }
      history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const recordMistake = useCallback((puzzleId: string, wrongUci: string) => {
    setLocalState((prev) => {
      const filtered = prev.mistakes.filter((m) => m.puzzleId !== puzzleId);
      return {
        ...prev,
        mistakes: [
          {puzzleId, timestamp: new Date().toISOString(), lastWrongMove: wrongUci},
          ...filtered,
        ].slice(0, 60),
      };
    });
  }, []);

  const finalizePuzzleSolved = useCallback(
    (usedHintLevel: 0 | 1 | 2, madeMistake: boolean) => {
      setPuzzleSolved(true);
      playChessSound('success', localState.soundEnabled);

      const base = BASE_POINTS[currentPuzzle.difficulty];
      const solveDuration = Math.max(1, elapsedSeconds - puzzleStartSec);
      const speedBonus = solveDuration <= 8 ? 40 : solveDuration <= 16 ? 25 : solveDuration <= 30 ? 10 : 0;
      const hintDeduction = usedHintLevel === 1 ? 25 : usedHintLevel === 2 ? 75 : 0;
      const mistakeDeduction = madeMistake ? 30 : 0;

      const nextStreak = madeMistake ? 0 : streak + 1;
      const streakBonus = madeMistake ? 0 : Math.min(60, nextStreak * 15);
      const earned = Math.max(25, base + speedBonus + streakBonus - hintDeduction - mistakeDeduction);

      const nextTotalScore = score + earned;
      const nextHits = madeMistake ? cleanHits : cleanHits + 1;
      const nextBestStreak = Math.max(bestRoundStreak, nextStreak);

      setScore(nextTotalScore);
      setCleanHits(nextHits);
      setStreak(nextStreak);
      setBestRoundStreak(nextBestStreak);

      setLocalState((prev) => ({
        ...prev,
        totalSolved: prev.totalSolved + 1,
        bestScore: Math.max(prev.bestScore, nextTotalScore),
        maxStreak: Math.max(prev.maxStreak, nextBestStreak),
        mistakes: madeMistake ? prev.mistakes : prev.mistakes.filter((m) => m.puzzleId !== currentPuzzle.id),
      }));
    },
    [
      bestRoundStreak,
      cleanHits,
      currentPuzzle.difficulty,
      currentPuzzle.id,
      elapsedSeconds,
      localState.soundEnabled,
      puzzleStartSec,
      score,
      streak,
    ]
  );

  const handleSquareClick = (sqIdx: number) => {
    if (puzzleSolved || opponentBusy || roundComplete) return;

    const clickedPiece = position.board[sqIdx];

    if (selectedSquare === null) {
      if (clickedPiece && clickedPiece.color === position.turn) {
        setSelectedSquare(sqIdx);
      }
      return;
    }

    if (selectedSquare === sqIdx) {
      setSelectedSquare(null);
      return;
    }

    // Switch selection if clicking another friendly piece
    if (clickedPiece && clickedPiece.color === position.turn) {
      setSelectedSquare(sqIdx);
      return;
    }

    // Attempt move from selectedSquare -> sqIdx (auto-queen on promotion)
    const candidate: LegalMove | undefined = legalMoves.find(
      (m) => m.from === selectedSquare && m.to === sqIdx && (!m.promotion || m.promotion === 'q')
    );

    if (!candidate) {
      setSelectedSquare(null);
      return;
    }

    const expectedUci = currentPuzzle.solution[solutionStep];
    if (candidate.uci !== expectedUci) {
      // Wrong move!
      playChessSound('wrong', localState.soundEnabled);
      setSelectedSquare(null);
      setWrongBanner(true);
      if (!hadWrongAttempt) {
        setHadWrongAttempt(true);
        setStreak(0);
        setScore((prev) => Math.max(0, prev - 30));
        recordMistake(currentPuzzle.id, candidate.uci);
      }
      return;
    }

    // Correct player move!
    setWrongBanner(false);
    setSelectedSquare(null);
    const nextPos = applyMove(position, candidate);
    setPosition(nextPos);
    setLastMove({from: candidate.from, to: candidate.to});
    playChessSound(candidate.captured ? 'capture' : 'move', localState.soundEnabled);

    const nextStep = solutionStep + 1;
    if (nextStep >= currentPuzzle.solution.length) {
      setSolutionStep(nextStep);
      finalizePuzzleSolved(hintLevel, hadWrongAttempt);
      return;
    }

    // Opponent forced reply
    setSolutionStep(nextStep);
    setOpponentBusy(true);
    const oppUci = currentPuzzle.solution[nextStep];
    replyTimerRef.current = window.setTimeout(() => {
      const oppLegal = getLegalMoves(nextPos);
      const oppMove = oppLegal.find((m) => m.uci === oppUci);
      if (oppMove) {
        const afterOpp = applyMove(nextPos, oppMove);
        setPosition(afterOpp);
        setLastMove({from: oppMove.from, to: oppMove.to});
        playChessSound(oppMove.captured ? 'capture' : 'move', localState.soundEnabled);
        setSolutionStep(nextStep + 1);
      }
      setOpponentBusy(false);
      replyTimerRef.current = null;
    }, 340);
  };

  const handleHintClick = (level: 1 | 2) => {
    if (puzzleSolved || roundComplete || hintLevel >= level) return;
    setHintLevel(level);
  };

  const handleResetPosition = () => {
    if (puzzleSolved || roundComplete) return;
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setPosition(parseFen(currentPuzzle.fen));
    setSolutionStep(0);
    setSelectedSquare(null);
    setLastMove(null);
    setOpponentBusy(false);
    setWrongBanner(false);
  };

  const completeRoundAndSaveDuel = useCallback(() => {
    setRoundComplete(true);
    if (
      incomingChallenge &&
      incomingChallenge.score !== null &&
      duelRecordedRef.current !== incomingChallenge.id
    ) {
      duelRecordedRef.current = incomingChallenge.id;
      const oppScore = incomingChallenge.score;
      const oppHits = incomingChallenge.hits;
      const oppSec = incomingChallenge.sec;

      let result: 'win' | 'loss' | 'draw' = 'draw';
      if (score > oppScore) result = 'win';
      else if (score < oppScore) result = 'loss';
      else if (cleanHits > oppHits) result = 'win';
      else if (cleanHits < oppHits) result = 'loss';
      else if (elapsedSeconds < oppSec) result = 'win';
      else if (elapsedSeconds > oppSec) result = 'loss';

      const newDuel: DuelRecord = {
        id: `${incomingChallenge.id}_${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        challengerName: incomingChallenge.name,
        category,
        difficulty,
        total: puzzles.length,
        myScore: score,
        oppScore,
        myHits: cleanHits,
        oppHits,
        mySec: elapsedSeconds,
        oppSec,
        result,
      };

      setLocalState((prev) => ({
        ...prev,
        duelHistory: [newDuel, ...prev.duelHistory].slice(0, 40),
      }));
    }
  }, [category, cleanHits, difficulty, elapsedSeconds, incomingChallenge, puzzles.length, score]);

  const handleNextOrFinish = () => {
    if (puzzleIndex + 1 >= puzzles.length) {
      completeRoundAndSaveDuel();
    } else {
      const nextIdx = puzzleIndex + 1;
      setPuzzleIndex(nextIdx);
      loadPuzzleIntoBoard(puzzles[nextIdx], elapsedSeconds);
    }
  };

  const handleSkipPuzzle = () => {
    setStreak(0);
    recordMistake(currentPuzzle.id, 'skip');
    handleNextOrFinish();
  };

  // Challenge payload for sharing the current round
  const sharePayload: ChallengePayload = useMemo(
    () => ({
      v: 1,
      id: roundId,
      cat: category,
      diff: difficulty,
      n: puzzles.length,
      pids: puzzles.map((p) => p.id),
      lang,
      name: localState.playerName.trim() || 'ChessCue Player',
      score: roundComplete ? score : null,
      hits: cleanHits,
      streak: bestRoundStreak,
      sec: elapsedSeconds,
    }),
    [
      bestRoundStreak,
      category,
      cleanHits,
      difficulty,
      elapsedSeconds,
      lang,
      localState.playerName,
      puzzles,
      roundComplete,
      roundId,
      score,
    ]
  );

  const shareUrl = useMemo(() => buildChallengeShareUrl(sharePayload), [sharePayload]);

  const whatsappHref = useMemo(() => {
    const catLabel = t.categories[category];
    const diffLabel = t.difficulties[difficulty];
    const text = roundComplete
      ? interpolate(t.challenge.whatsappTextSolved, {
          score,
          hits: cleanHits,
          total: puzzles.length,
          streak: bestRoundStreak,
          sec: elapsedSeconds,
          cat: catLabel,
          diff: diffLabel,
          url: shareUrl,
        })
      : interpolate(t.challenge.whatsappTextSeed, {
          total: puzzles.length,
          cat: catLabel,
          diff: diffLabel,
          url: shareUrl,
        });
    return buildWhatsAppUrl(text);
  }, [
    bestRoundStreak,
    category,
    cleanHits,
    difficulty,
    elapsedSeconds,
    puzzles.length,
    roundComplete,
    score,
    shareUrl,
    t.categories,
    t.challenge.whatsappTextSeed,
    t.challenge.whatsappTextSolved,
    t.difficulties,
  ]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Fallback copy via temporary input
      const temp = document.createElement('input');
      temp.value = shareUrl;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const handleSendRematch = () => {
    const seed = randomSeed();
    const mistakeIds = localState.mistakes.map((m) => m.puzzleId);
    const rematchPuzzles = selectRoundPuzzles(category, difficulty, roundLength, mistakeIds, seed);
    startLoadedRound(rematchPuzzles, category, difficulty, seed, null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(localState, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chesscue-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateAndNormalizeState(JSON.parse(text));
      setLocalState(parsed);
      setImportStatus({type: 'ok', text: t.storage.importSuccess});
    } catch {
      setImportStatus({type: 'err', text: t.storage.importError});
    }
    e.target.value = '';
    window.setTimeout(() => setImportStatus(null), 3500);
  };

  const puzzleText = currentPuzzle.text[lang] ?? currentPuzzle.text.en;
  const solutionSans = useMemo(
    () => formatSolutionLine(currentPuzzle.fen, currentPuzzle.solution),
    [currentPuzzle.fen, currentPuzzle.solution]
  );

  // Determine duel outcome for summary banner
  const duelOutcome: 'win' | 'loss' | 'draw' | null = useMemo(() => {
    if (!roundComplete || !incomingChallenge || incomingChallenge.score === null) return null;
    if (score > incomingChallenge.score) return 'win';
    if (score < incomingChallenge.score) return 'loss';
    if (cleanHits > incomingChallenge.hits) return 'win';
    if (cleanHits < incomingChallenge.hits) return 'loss';
    if (elapsedSeconds < incomingChallenge.sec) return 'win';
    if (elapsedSeconds > incomingChallenge.sec) return 'loss';
    return 'draw';
  }, [cleanHits, elapsedSeconds, incomingChallenge, roundComplete, score]);

  const hint1Idx = hintLevel >= 1 ? squareToIndex(currentPuzzle.hint1Square) : null;
  const hint2Idx = hintLevel >= 2 ? squareToIndex(currentPuzzle.hint2Square) : null;
  const sideInCheck = isInCheck(position, position.turn);

  const totalPlayerMoves = Math.ceil(currentPuzzle.solution.length / 2);
  const currentPlayerMoveNum = Math.min(totalPlayerMoves, Math.floor(solutionStep / 2) + 1);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <SeoHeadSync lang={lang} t={t} />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#trainer"
            className="text-xl font-extrabold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            ChessCue
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#trainer" className="hover:text-[#1E40AF] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t.nav.trainer}
            </a>
            <a href="#duel-panel" className="hover:text-[#1E40AF] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t.nav.duel}
            </a>
            <a href="#gear" className="hover:text-[#1E40AF] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t.nav.gear}
            </a>
            <a href="#guide" className="hover:text-[#1E40AF] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t.nav.guide}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleStartNewRound()}
              className="px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.newRound}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero Header & Language Selector */}
        <section id="trainer" className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              {t.seo.h1}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
              {t.seo.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="lang-select" className="sr-only">
              Language
            </label>
            <select
              id="lang-select"
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value as LangCode)}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-[#1E40AF] cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.nativeName} ({item.code.toUpperCase()})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setLocalState((prev) => ({...prev, soundEnabled: !prev.soundEnabled}))
              }
              aria-label={localState.soundEnabled ? t.controls.soundOn : t.controls.soundOff}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {localState.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {localState.soundEnabled ? t.controls.soundOn : t.controls.soundOff}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-600" aria-hidden="true" />
              <span className="hidden sm:inline">{t.controls.printSummary}</span>
            </button>
          </div>
        </section>

        {/* Incoming #c= Friend Challenge Banner */}
        {incomingChallenge && (
          <div className="no-print rounded-xl border border-[#D97706]/40 bg-amber-50/70 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Swords className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">{t.challenge.incomingTitle}</h2>
                <p className="text-xs sm:text-sm text-slate-700 mt-0.5 tabular-nums">
                  {incomingChallenge.score !== null
                    ? interpolate(t.challenge.incomingDesc, {
                        name: incomingChallenge.name,
                        score: incomingChallenge.score,
                        hits: incomingChallenge.hits,
                        total: incomingChallenge.n,
                        streak: incomingChallenge.streak,
                        sec: incomingChallenge.sec,
                      })
                    : interpolate(t.challenge.blindChallengeDesc, {
                        name: incomingChallenge.name,
                        total: incomingChallenge.n,
                      })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleStartNewRound()}
              className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.newRound}
            </button>
          </div>
        )}

        {/* Filter & Round Configuration Toolbar */}
        <section className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.controls.categoryLabel}>
              {(
                ['all', 'tactics', 'strategy', 'endgames', 'opening', 'mistakes'] as FilterCategory[]
              ).map((cat) => {
                const active = category === cat;
                const label =
                  cat === 'mistakes'
                    ? `${t.categories.mistakes} (${localState.mistakes.length})`
                    : t.categories[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleStartNewRound(cat, difficulty, roundLength)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1E40AF] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Difficulty & Length Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg" role="group" aria-label={t.controls.difficultyLabel}>
                {(['club', 'open', 'master'] as PuzzleDifficulty[]).map((diff) => {
                  const active = difficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => handleStartNewRound(category, diff, roundLength)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.difficulties[diff]}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg" role="group" aria-label={t.controls.roundLengthLabel}>
                {ROUND_LENGTHS.map((len) => {
                  const active = roundLength === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => handleStartNewRound(category, difficulty, len)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {len} {t.controls.puzzlesUnit}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {mistakesEmptyNotice && (
            <p className="text-xs text-slate-600">{t.board.noMistakesYet}</p>
          )}
        </section>

        {/* Live Tabular-Nums Scoreboard Bar */}
        <section className="no-print grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <div className="text-xs text-slate-500">{t.hud.puzzleLabel}</div>
            <div className="text-lg font-bold font-mono-tabular text-slate-900">
              {Math.min(puzzleIndex + 1, puzzles.length)} / {puzzles.length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <div className="text-xs text-slate-500">{t.hud.scoreLabel}</div>
            <div className="text-lg font-bold font-mono-tabular text-[#1E40AF]">
              {score} {t.hud.ptsUnit}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <div className="text-xs text-slate-500">{t.hud.hitsLabel}</div>
            <div className="text-lg font-bold font-mono-tabular text-[#059669]">
              {cleanHits} / {puzzles.length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <div className="text-xs text-slate-500">{t.hud.streakLabel}</div>
            <div className="text-lg font-bold font-mono-tabular text-[#D97706]">
              {streak}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <div className="text-xs text-slate-500">{t.hud.timeLabel}</div>
            <div className="text-lg font-bold font-mono-tabular text-slate-900">
              {elapsedSeconds} {t.hud.secUnit}
            </div>
          </div>
        </section>

        {/* Primary Workspace: Round Summary OR Active Interactive Board */}
        {roundComplete ? (
          <section
            id="duel-panel"
            className="no-print bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6 animate-settle"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  {duelOutcome === 'win'
                    ? t.challenge.duelWin
                    : duelOutcome === 'loss'
                      ? t.challenge.duelLoss
                      : duelOutcome === 'draw'
                        ? t.challenge.duelDraw
                        : t.challenge.summaryTitle}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {t.categories[category]} · {t.difficulties[difficulty]} · {puzzles.length} {t.controls.puzzlesUnit}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {incomingChallenge && (
                  <button
                    type="button"
                    onClick={handleSendRematch}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D97706] text-white text-sm font-semibold hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Swords className="w-4 h-4" aria-hidden="true" />
                    <span>{t.challenge.sendRematch}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleStartNewRound()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{t.challenge.playAgain}</span>
                </button>
                {localState.mistakes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleStartNewRound('mistakes', difficulty, Math.min(6, localState.mistakes.length))}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.challenge.reviewMistakesBtn} ({localState.mistakes.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Head-to-Head Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-lg p-5 bg-[#F8FAFC]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#1E40AF]">{t.svg.youLabel}</span>
                  <Trophy className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                </div>
                <div className="grid grid-cols-4 gap-3 font-mono-tabular">
                  <div>
                    <div className="text-xs text-slate-500">{t.hud.scoreLabel}</div>
                    <div className="text-xl font-bold text-slate-900">{score}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{t.hud.hitsLabel}</div>
                    <div className="text-xl font-bold text-[#059669]">
                      {cleanHits}/{puzzles.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{t.hud.streakLabel}</div>
                    <div className="text-xl font-bold text-[#D97706]">{bestRoundStreak}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{t.hud.timeLabel}</div>
                    <div className="text-xl font-bold text-slate-900">{elapsedSeconds}s</div>
                  </div>
                </div>
              </div>

              {incomingChallenge && incomingChallenge.score !== null ? (
                <div className="border border-slate-200 rounded-lg p-5 bg-[#F8FAFC]">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-[#D97706]">
                      {t.svg.rivalLabel}: {incomingChallenge.name}
                    </span>
                    <Swords className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  </div>
                  <div className="grid grid-cols-4 gap-3 font-mono-tabular">
                    <div>
                      <div className="text-xs text-slate-500">{t.hud.scoreLabel}</div>
                      <div className="text-xl font-bold text-slate-900">{incomingChallenge.score}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">{t.hud.hitsLabel}</div>
                      <div className="text-xl font-bold text-slate-800">
                        {incomingChallenge.hits}/{incomingChallenge.n}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">{t.hud.streakLabel}</div>
                      <div className="text-xl font-bold text-slate-800">{incomingChallenge.streak}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">{t.hud.timeLabel}</div>
                      <div className="text-xl font-bold text-slate-900">{incomingChallenge.sec}s</div>
                    </div>
                  </div>
                </div>
              ) : (
                <ChessCueSvg
                  position={position}
                  puzzleIndex={puzzles.length - 1}
                  totalPuzzles={puzzles.length}
                  currentScore={score}
                  elapsedSeconds={elapsedSeconds}
                  challengerScore={null}
                  challengerSeconds={null}
                  puzzleStep={1}
                  puzzleTotalSteps={1}
                  t={t}
                />
              )}
            </div>

            {/* Share Challenge on WhatsApp / Copy Link */}
            <div className="border border-slate-200 rounded-lg p-5 bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <h3 className="text-sm font-bold text-slate-900">{t.challenge.shareTitle}</h3>
                <input
                  type="text"
                  maxLength={24}
                  value={localState.playerName}
                  onChange={(e) =>
                    setLocalState((prev) => ({...prev, playerName: e.target.value}))
                  }
                  placeholder={t.controls.playerNamePlaceholder}
                  className="w-full sm:w-64 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-[#1E40AF]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.challenge.whatsappBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>{copiedLink ? t.challenge.copiedConfirm : t.challenge.copyLinkBtn}</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Stage: Interactive 8x8 Chessboard */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
              {/* Turn & Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-4 h-4 rounded-sm border border-slate-700 inline-block ${
                      position.turn === 'w' ? 'bg-white' : 'bg-slate-900'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold text-slate-900">
                    {position.turn === 'w' ? t.board.whiteToMove : t.board.blackToMove}
                  </span>
                  {sideInCheck && !puzzleSolved && (
                    <span className="text-xs font-semibold text-red-700">
                      · {t.board.checkNotice}
                    </span>
                  )}
                  {opponentBusy && (
                    <span className="text-xs font-medium text-[#1E40AF]">
                      · {t.board.opponentThinking}
                    </span>
                  )}
                </div>

                <div className="text-xs font-mono-tabular text-slate-500">
                  {t.board.stepOf} {currentPlayerMoveNum}/{totalPlayerMoves}
                </div>
              </div>

              <ChessBoard
                position={position}
                orientation={boardOrientation}
                legalMoves={legalMoves}
                selectedSquare={selectedSquare}
                lastMove={lastMove}
                hint1SquareIdx={hint1Idx}
                hint2SquareIdx={hint2Idx}
                solved={puzzleSolved}
                disabled={puzzleSolved || opponentBusy}
                onSquareClick={handleSquareClick}
              />

              <p className="text-xs text-slate-500 text-center mt-2.5">{t.board.flippedLabel}</p>
            </div>

            {/* Right Control & Concept Deck */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{t.categories[currentPuzzle.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.difficulties[currentPuzzle.difficulty]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">{puzzleText.motif}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">{puzzleText.title}</h2>
                </div>

                {/* Wrong Move Inline Feedback */}
                {wrongBanner && !puzzleSolved && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-800 animate-settle">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                    <span>{t.board.wrongMoveMsg}</span>
                  </div>
                )}

                {/* Gradual Hint Buttons with Visible Costs */}
                {!puzzleSolved && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={hintLevel >= 1}
                      onClick={() => handleHintClick(1)}
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                        hintLevel >= 1
                          ? 'border-amber-200 bg-amber-50 text-amber-800 cursor-default'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-800 hover:border-[#D97706]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Lightbulb className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t.board.hint1Btn}</span>
                      </span>
                      <span className="font-mono-tabular text-[#B45309] shrink-0">{t.board.hint1Cost}</span>
                    </button>

                    <button
                      type="button"
                      disabled={hintLevel >= 2}
                      onClick={() => handleHintClick(2)}
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                        hintLevel >= 2
                          ? 'border-amber-200 bg-amber-50 text-amber-800 cursor-default'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-800 hover:border-[#D97706]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Lightbulb className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t.board.hint2Btn}</span>
                      </span>
                      <span className="font-mono-tabular text-[#B45309] shrink-0">{t.board.hint2Cost}</span>
                    </button>
                  </div>
                )}

                {/* Revealed Hints */}
                {hintLevel >= 1 && !puzzleSolved && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 space-y-2 text-xs text-slate-800 animate-settle">
                    <p>
                      <strong className="text-[#B45309]">{t.board.hint1Btn}:</strong> {puzzleText.hint1}
                    </p>
                    {hintLevel >= 2 && (
                      <p>
                        <strong className="text-[#B45309]">{t.board.hint2Btn}:</strong> {puzzleText.hint2}
                      </p>
                    )}
                  </div>
                )}

                {/* Immediate Didactic Explanation on Solve */}
                {puzzleSolved ? (
                  <div className="rounded-lg border border-[#059669]/35 bg-emerald-50/70 p-4 space-y-3 animate-settle">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#059669]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{t.board.solvedBadge}</span>
                      </span>
                      <span className="text-xs font-mono-tabular font-semibold text-slate-700">
                        {t.board.solutionLineLabel}: {solutionSans.join(' ')}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">{puzzleText.explanation}</p>
                    <button
                      type="button"
                      onClick={handleNextOrFinish}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors cursor-pointer"
                    >
                      {puzzleIndex + 1 >= puzzles.length ? t.board.finishRound : t.board.nextPuzzle}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleResetPosition}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.board.resetPos}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipPuzzle}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.board.skipPuzzle}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Static SVG Position & Duel Diagram (ChessCueSvg) */}
              <ChessCueSvg
                position={position}
                puzzleIndex={puzzleIndex}
                totalPuzzles={puzzles.length}
                currentScore={score}
                elapsedSeconds={elapsedSeconds}
                challengerScore={incomingChallenge?.score ?? null}
                challengerSeconds={incomingChallenge?.score !== null && incomingChallenge ? incomingChallenge.sec : null}
                puzzleStep={solutionStep}
                puzzleTotalSteps={currentPuzzle.solution.length}
                t={t}
              />

              {/* Direct Challenge Share Bar (Always Accessible) */}
              <div id="duel-panel" className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{t.challenge.shareTitle}</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={localState.playerName}
                    onChange={(e) =>
                      setLocalState((prev) => ({...prev, playerName: e.target.value}))
                    }
                    placeholder={t.controls.playerNamePlaceholder}
                    className="w-36 px-2.5 py-1 rounded border border-slate-200 bg-[#F8FAFC] text-xs text-slate-800 focus-visible:outline-2 focus-visible:outline-[#1E40AF]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.challenge.whatsappBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] text-slate-800 text-xs font-semibold hover:border-slate-300 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {copiedLink ? t.challenge.copiedConfirm : t.challenge.copyLinkBtn}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Local Progress, Notes, Duel History & JSON Export/Import */}
        <section className="no-print bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900">{t.storage.panelTitle}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-800 hover:border-slate-300 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.storage.exportJson}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-800 hover:border-slate-300 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.storage.importJson}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />

              {localState.mistakes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLocalState((prev) => ({...prev, mistakes: []}))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:text-red-700 hover:border-red-200 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.storage.clearMistakes}</span>
                </button>
              )}
            </div>
          </div>

          {importStatus && (
            <div
              className={`text-xs font-medium px-3 py-2 rounded-md border ${
                importStatus.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {importStatus.text}
            </div>
          )}

          {/* Personal KPI strip */}
          <div className="grid grid-cols-3 gap-3 text-sm font-mono-tabular">
            <div className="border border-slate-200 rounded-lg p-3 bg-[#F8FAFC]">
              <div className="text-xs font-sans text-slate-500">{t.hud.bestLabel}</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                {localState.bestScore} {t.hud.ptsUnit}
              </div>
            </div>
            <div className="border border-slate-200 rounded-lg p-3 bg-[#F8FAFC]">
              <div className="text-xs font-sans text-slate-500">{t.hud.maxStreakLabel}</div>
              <div className="text-lg font-bold text-[#D97706] mt-0.5">{localState.maxStreak}</div>
            </div>
            <div className="border border-slate-200 rounded-lg p-3 bg-[#F8FAFC]">
              <div className="text-xs font-sans text-slate-500">{t.hud.mistakesCountLabel}</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">{localState.mistakes.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="study-notes" className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.storage.notesLabel}
              </label>
              <textarea
                id="study-notes"
                rows={4}
                value={localState.notes}
                onChange={(e) =>
                  setLocalState((prev) => ({...prev, notes: e.target.value}))
                }
                placeholder={t.storage.notesPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-[#1E40AF]"
              />
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-700 mb-1.5">{t.storage.duelHistoryTitle}</h3>
              {localState.duelHistory.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-xs text-slate-500 h-[106px] flex items-center">
                  {t.storage.noDuelsYet}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 max-h-[120px] overflow-y-auto">
                  {localState.duelHistory.slice(0, 6).map((d) => (
                    <div
                      key={d.id}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono-tabular"
                    >
                      <span className="font-sans font-medium text-slate-800 truncate">
                        vs {d.challengerName}
                      </span>
                      <span className="text-slate-600 shrink-0">
                        {d.myScore}–{d.oppScore} · {d.mySec}s
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          d.result === 'win'
                            ? 'text-[#059669]'
                            : d.result === 'loss'
                              ? 'text-red-700'
                              : 'text-[#D97706]'
                        }`}
                      >
                        {d.result === 'win'
                          ? t.storage.winTag
                          : d.result === 'loss'
                            ? t.storage.lossTag
                            : t.storage.drawTag}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Ad Slot 1: Between Trainer & Affiliate/SEO Editorial */}
        <MediaNetSlot slotId="trainer-mid-leaderboard" label={t.ad.label} />

        {/* Contextual Amazon.es Affiliate Gear Block */}
        <AffiliateShowcase t={t} />

        {/* Editorial SEO Guide, FAQ Accordion & Related Bastelar Links */}
        <EditorialSeoSection t={t} />

        {/* Ad Slot 2: Bottom of Page */}
        <MediaNetSlot slotId="footer-bottom-leaderboard" label={t.ad.label} />
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>{t.footer.copyright}</span>
          <span className="font-mono-tabular">{t.footer.canonicalNote}</span>
        </div>
      </footer>

      {/* Ink-Friendly Printable Worksheet (@media print) */}
      <PrintSummary
        puzzles={puzzles}
        lang={lang}
        t={t}
        score={score}
        hits={cleanHits}
        streak={bestRoundStreak}
        elapsedSeconds={elapsedSeconds}
        notes={localState.notes}
      />
    </div>
  );
}
