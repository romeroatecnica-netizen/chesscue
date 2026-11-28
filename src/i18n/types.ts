import {LangCode} from '../config/site';

export interface FaqItem {
  q: string;
  a: string;
}

export interface EditorialSection {
  title: string;
  body: string;
}

export interface AffiliateProductCopy {
  title: string;
  subtitle: string;
  badge: string;
  cta: string;
}

export interface TranslationBundle {
  seo: {
    title: string;
    description: string;
    h1: string;
    subtitle: string;
  };
  nav: {
    trainer: string;
    duel: string;
    gear: string;
    guide: string;
    newRound: string;
  };
  categories: {
    all: string;
    tactics: string;
    strategy: string;
    endgames: string;
    opening: string;
    mistakes: string;
  };
  difficulties: {
    club: string;
    open: string;
    master: string;
  };
  controls: {
    categoryLabel: string;
    difficultyLabel: string;
    roundLengthLabel: string;
    puzzlesUnit: string;
    startRound: string;
    soundOn: string;
    soundOff: string;
    printSummary: string;
    playerNamePlaceholder: string;
  };
  board: {
    whiteToMove: string;
    blackToMove: string;
    flippedLabel: string;
    stepOf: string;
    hint1Btn: string;
    hint2Btn: string;
    hint1Cost: string;
    hint2Cost: string;
    resetPos: string;
    nextPuzzle: string;
    finishRound: string;
    skipPuzzle: string;
    solvedBadge: string;
    wrongMoveMsg: string;
    opponentThinking: string;
    solutionLineLabel: string;
    checkNotice: string;
    noMistakesYet: string;
  };
  hud: {
    puzzleLabel: string;
    scoreLabel: string;
    hitsLabel: string;
    streakLabel: string;
    timeLabel: string;
    bestLabel: string;
    maxStreakLabel: string;
    mistakesCountLabel: string;
    ptsUnit: string;
    secUnit: string;
  };
  svg: {
    diagramTitle: string;
    materialLabel: string;
    evenLabel: string;
    roundProgress: string;
    duelTarget: string;
    youLabel: string;
    rivalLabel: string;
    parLabel: string;
  };
  challenge: {
    incomingTitle: string;
    incomingDesc: string;
    blindChallengeDesc: string;
    shareTitle: string;
    whatsappBtn: string;
    copyLinkBtn: string;
    copiedConfirm: string;
    whatsappTextSolved: string;
    whatsappTextSeed: string;
    summaryTitle: string;
    duelWin: string;
    duelLoss: string;
    duelDraw: string;
    accuracyLabel: string;
    sendRematch: string;
    playAgain: string;
    reviewMistakesBtn: string;
  };
  storage: {
    panelTitle: string;
    notesLabel: string;
    notesPlaceholder: string;
    exportJson: string;
    importJson: string;
    clearMistakes: string;
    importSuccess: string;
    importError: string;
    duelHistoryTitle: string;
    noDuelsYet: string;
    winTag: string;
    lossTag: string;
    drawTag: string;
  };
  affiliate: {
    sectionTitle: string;
    sectionSubtitle: string;
    disclosure: string;
    priceNote: string;
    products: {
      wooden_set: AffiliateProductCopy;
      digital_clock: AffiliateProductCopy;
      tactics_book: AffiliateProductCopy;
      travel_set: AffiliateProductCopy;
    };
  };
  ad: {
    label: string;
  };
  editorial: {
    heading: string;
    intro: string;
    sections: EditorialSection[];
    formatsTitle: string;
    formats: EditorialSection[];
    transparentNotice: string;
    faqTitle: string;
    faqs: FaqItem[];
  };
  related: {
    heading: string;
    chessScoutDesc: string;
    logicMathDesc: string;
    visitLabel: string;
  };
  footer: {
    copyright: string;
    canonicalNote: string;
  };
  print: {
    reportTitle: string;
    generatedOn: string;
    solutionLabel: string;
  };
}

export type TranslationsMap = Record<LangCode, TranslationBundle>;
