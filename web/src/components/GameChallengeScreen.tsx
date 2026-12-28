import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AnnualDilemma,
  DecisionCard,
  DifficultyLevel,
  DilemmaOption,
  GameMetrics,
  GameOverReason,
  GameStatus,
  MacroState,
  TurnFeedback,
  TurnSummary,
} from '../types';
import { getDifficultyConfig } from '../simulation/difficultyConfig';
import { AppleRadialGauge } from './AppleRadialGauge';
import { CampaignHud } from './game/CampaignHud';
import { DilemmaPanel } from './game/DilemmaPanel';
import { ReformCardDeck } from './game/ReformCardDeck';
import { TrajectoryChart } from './game/TrajectoryChart';
import { GameResultModal } from './game/GameResultModal';
import { TurnFeedbackModal } from './game/TurnFeedbackModal';
import { DevSandboxDrawer } from './game/DevSandboxDrawer';
import {
  InteractiveTutorialDock,
  TUTORIAL_TOUR_STEPS,
  TutorialZoneId,
} from './game/InteractiveTutorialDock';
import { Coins, Heart, Shield, Zap } from 'lucide-react';

interface GameChallengeScreenProps {
  macro: MacroState;
  history: MacroState[];
  metrics: GameMetrics;
  gameStatus: GameStatus;
  gameOverReason: GameOverReason;
  currentDilemma?: AnnualDilemma;
  lastFeedback: TurnFeedback | null;
  onSelectDilemmaOption: (option?: DilemmaOption) => void;
  cards: DecisionCard[];
  playedCardIds: string[];
  onPlayCard: (card: DecisionCard) => void;
  onRestartGame: () => void;
  difficulty: DifficultyLevel;
  onDifficultyChange: (diff: DifficultyLevel) => void;
  devMode: boolean;
  extraCreditMrd: number;
  onExtraCreditChange: (val: number) => void;
  retirementShiftMonths: number;
  onRetirementShiftChange: (val: number) => void;
  forceHaltelinie: boolean;
  onToggleHaltelinie: () => void;
  tutorialActive?: boolean;
  onFinishTutorial?: () => void;
  totalRounds: number;
  targetYear: number;
  showTurnFeedbackModal: boolean;
  lastTurnSummary: TurnSummary | null;
  onDismissTurnSummary: () => void;
  onSetShowTurnFeedbackModal: (show: boolean) => void;
}

interface TutorialSectionFrameProps {
  zoneId: TutorialZoneId;
  tutorialActive: boolean;
  focusedZone: TutorialZoneId;
  sectionRef: (el: HTMLDivElement | null) => void;
  children: React.ReactNode;
}

const TutorialSectionFrame: React.FC<TutorialSectionFrameProps> = ({
  zoneId,
  tutorialActive,
  focusedZone,
  sectionRef,
  children,
}) => {
  const isFocused = tutorialActive && focusedZone === zoneId;
  const isDimmed = tutorialActive && focusedZone !== zoneId;

  return (
    <motion.div
      ref={sectionRef}
      animate={{
        opacity: isDimmed ? 0.35 : 1,
      }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`relative rounded-2xl ${tutorialActive ? 'pointer-events-none select-none' : ''}`}
    >
      {children}

      <AnimatePresence>
        {isFocused && (
          <motion.div
            key={`spotlight-${zoneId}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute -inset-1.5 rounded-[20px] border border-amber-400/75 ring-1 ring-amber-400/20"
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export const GameChallengeScreen: React.FC<GameChallengeScreenProps> = ({
  macro,
  history,
  metrics,
  gameStatus,
  gameOverReason,
  currentDilemma,
  lastFeedback,
  onSelectDilemmaOption,
  cards,
  playedCardIds,
  onPlayCard,
  onRestartGame,
  difficulty,
  onDifficultyChange,
  devMode,
  extraCreditMrd,
  onExtraCreditChange,
  retirementShiftMonths,
  onRetirementShiftChange,
  forceHaltelinie,
  onToggleHaltelinie,
  tutorialActive = false,
  onFinishTutorial,
  totalRounds,
  targetYear,
  showTurnFeedbackModal,
  lastTurnSummary,
  onDismissTurnSummary,
  onSetShowTurnFeedbackModal,
}) => {
  const [tutorialStep, setTutorialStep] = useState<number>(0);
  const zoneRefs = useRef<Partial<Record<TutorialZoneId, HTMLDivElement | null>>>({});
  const prevTutorialActive = useRef<boolean>(tutorialActive);

  useEffect(() => {
    if (tutorialActive && !prevTutorialActive.current) {
      setTutorialStep(0);
    } else if (!tutorialActive && prevTutorialActive.current) {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        window.scrollTo(0, 0);
      }
    }
    prevTutorialActive.current = tutorialActive;
  }, [tutorialActive]);

  const activeStep = TUTORIAL_TOUR_STEPS[tutorialStep] ?? TUTORIAL_TOUR_STEPS[0];

  useEffect(() => {
    if (!tutorialActive) return;
    const targetEl = zoneRefs.current[activeStep.zone];
    if (!targetEl) return;

    const timer = window.setTimeout(() => {
      try {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        targetEl.scrollIntoView();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [tutorialActive, activeStep.zone]);

  const cfg = getDifficultyConfig(difficulty);
  const reservePercent = Math.min(100, (metrics.reserveMonths / 2.0) * 100);
  const fundPercent = Math.min(100, (macro.generationCapitalFund / 250.0) * 100);

  const youthStatus =
    metrics.youthSatisfaction < 25 || macro.contributionRate > cfg.maxContributionRate - 0.5
      ? 'critical'
      : metrics.youthSatisfaction < 50 || macro.contributionRate > cfg.ratePenaltyThreshold + 0.5
      ? 'elevated'
      : 'nominal';

  const retireeStatus =
    metrics.retireeSatisfaction < 25 || macro.pensionLevel < cfg.minPensionLevel + 0.3
      ? 'critical'
      : metrics.retireeSatisfaction < 50 || macro.pensionLevel < 47.8
      ? 'elevated'
      : 'nominal';

  const reserveStatus =
    metrics.reserveMonths < 0.35
      ? 'critical'
      : metrics.reserveMonths < 0.75
      ? 'elevated'
      : 'nominal';

  const fundStatus =
    macro.year >= 2035 && macro.generationCapitalFund < 140
      ? 'elevated'
      : 'nominal';

  const handleFinish = () => {
    onFinishTutorial?.();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`space-y-6 transition-[padding] duration-300 ${tutorialActive ? 'pb-56 sm:pb-48' : ''}`}>
        <GameResultModal
          gameStatus={gameStatus}
          gameOverReason={gameOverReason}
          macro={macro}
          metrics={metrics}
          difficulty={difficulty}
          totalRounds={totalRounds}
          targetYear={targetYear}
          onRestartGame={onRestartGame}
        />

        {gameStatus === 'playing' && (
          <TurnFeedbackModal
            summary={lastTurnSummary}
            showFuturePopups={showTurnFeedbackModal}
            onContinue={onDismissTurnSummary}
            onSetShowFuturePopups={onSetShowTurnFeedbackModal}
          />
        )}

        <TutorialSectionFrame
          zoneId="hud"
          tutorialActive={tutorialActive}
          focusedZone={activeStep.zone}
          sectionRef={(el) => {
            zoneRefs.current.hud = el;
          }}
        >
          <CampaignHud
            macro={macro}
            metrics={metrics}
            difficulty={difficulty}
            onDifficultyChange={onDifficultyChange}
            onRestartGame={onRestartGame}
            lastFeedback={lastFeedback}
            targetYear={targetYear}
          />
        </TutorialSectionFrame>

        {/* 4 Makro-Vitalwerte */}
        <TutorialSectionFrame
          zoneId="gauges"
          tutorialActive={tutorialActive}
          focusedZone={activeStep.zone}
          sectionRef={(el) => {
            zoneRefs.current.gauges = el;
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AppleRadialGauge
              value={metrics.youthSatisfaction}
              label="Jugend & Zahler"
              subtext={`Beitragssatz ${macro.contributionRate.toFixed(1)} %`}
              footerLabel={`Grenze max. ${cfg.maxContributionRate.toFixed(1)} %`}
              icon={<Zap className="w-3.5 h-3.5 text-amber-400" />}
              colorScheme="gold"
              statusLevel={youthStatus}
            />

            <AppleRadialGauge
              value={metrics.retireeSatisfaction}
              label="Senioren & Rentner"
              subtext={`Rentenniveau ${macro.pensionLevel.toFixed(1)} %`}
              footerLabel={`Grenze min. ${cfg.minPensionLevel.toFixed(1)} %`}
              icon={<Heart className="w-3.5 h-3.5 text-rose-400" />}
              colorScheme="rose"
              statusLevel={retireeStatus}
            />

            <AppleRadialGauge
              value={reservePercent}
              label="Rentenrücklage"
              subtext={`${metrics.reserveMonths.toFixed(2)} Monatsausgaben`}
              footerLabel="Insolvenz ab 0,00 Mon."
              icon={<Shield className="w-3.5 h-3.5 text-sky-400" />}
              colorScheme="sky"
              statusLevel={reserveStatus}
            />

            <AppleRadialGauge
              value={fundPercent}
              label="Generationenkapital"
              subtext={`${macro.generationCapitalFund.toFixed(1)} Mrd. € Bestand`}
              footerLabel={
                macro.year >= 2035
                  ? `GRV-Entlastung ${macro.fundPayoutToGRV.toFixed(1)} Mrd. €`
                  : `Rendite ${macro.marketReturnPercent.toFixed(1)} % p.a.`
              }
              icon={<Coins className="w-3.5 h-3.5 text-emerald-400" />}
              colorScheme="emerald"
              statusLevel={fundStatus}
            />
          </div>
        </TutorialSectionFrame>

        <TutorialSectionFrame
          zoneId="dilemma"
          tutorialActive={tutorialActive}
          focusedZone={activeStep.zone}
          sectionRef={(el) => {
            zoneRefs.current.dilemma = el;
          }}
        >
          <DilemmaPanel
            year={macro.year}
            dilemma={currentDilemma}
            politicalCapital={metrics.politicalCapital}
            onSelectOption={onSelectDilemmaOption}
          />
        </TutorialSectionFrame>

        <TutorialSectionFrame
          zoneId="cards"
          tutorialActive={tutorialActive}
          focusedZone={activeStep.zone}
          sectionRef={(el) => {
            zoneRefs.current.cards = el;
          }}
        >
          <ReformCardDeck
            cards={cards}
            playedCardIds={playedCardIds}
            politicalCapital={metrics.politicalCapital}
            onPlayCard={onPlayCard}
          />
        </TutorialSectionFrame>

        <TutorialSectionFrame
          zoneId="chart"
          tutorialActive={tutorialActive}
          focusedZone={activeStep.zone}
          sectionRef={(el) => {
            zoneRefs.current.chart = el;
          }}
        >
          <TrajectoryChart history={history} difficulty={difficulty} targetYear={targetYear} />
        </TutorialSectionFrame>

        {devMode && (
          <DevSandboxDrawer
            extraCreditMrd={extraCreditMrd}
            onExtraCreditChange={onExtraCreditChange}
            retirementShiftMonths={retirementShiftMonths}
            onRetirementShiftChange={onRetirementShiftChange}
            forceHaltelinie={forceHaltelinie}
            onToggleHaltelinie={onToggleHaltelinie}
          />
        )}

        <InteractiveTutorialDock
          active={tutorialActive}
          stepIndex={tutorialStep}
          targetYear={targetYear}
          onSelectStep={setTutorialStep}
          onNext={() =>
            setTutorialStep((prev) => Math.min(TUTORIAL_TOUR_STEPS.length - 1, prev + 1))
          }
          onPrev={() => setTutorialStep((prev) => Math.max(0, prev - 1))}
          onFinish={handleFinish}
        />
      </div>
    </MotionConfig>
  );
};
