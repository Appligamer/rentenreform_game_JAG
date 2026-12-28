import { useEffect, useRef, useState } from 'react';
import { usePensionGame } from './hooks/usePensionGame';
import { getDifficultyConfig } from './simulation/difficultyConfig';
import { calculateAwardTier } from './simulation/gameBalanceEngine';
import { Navbar, AppTab } from './components/Navbar';
import { ToastBanner } from './components/ToastBanner';
import { GameChallengeScreen } from './components/GameChallengeScreen';
import { CitizenSimulation } from './components/CitizenSimulation';
import { RulesMissionView } from './components/RulesMissionView';
import { DesignerAssetExplorer } from './components/DesignerAssetExplorer';
import { PlatformExportHub } from './components/PlatformExportHub';
import { ConsoleLogOverlayTab } from './components/ConsoleLogOverlayTab';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SettingsModal } from './components/SettingsModal';
import { consoleLogger } from './utils/consoleLogger';
import { soundEngine } from './utils/soundEffects';
import { hapticEngine } from './utils/haptics';
import {
  AppSettings,
  getTargetYear,
  loadSettings,
  resetSettings,
  saveSettings,
} from './utils/settings';
import {
  clearScoreHistory,
  createRunId,
  loadScoreHistory,
  SavedRunScore,
  upsertRunScore,
} from './utils/scoreHistory';
import { DifficultyLevel } from './types';

export default function App() {
  const [showWelcome, setShowWelcome] = useState<boolean>(true);
  const [tutorialActive, setTutorialActive] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<AppTab>('game');
  const [devMode, setDevMode] = useState<boolean>(false);
  const [errorCount, setErrorCount] = useState<number>(0);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [scoreHistory, setScoreHistory] = useState<SavedRunScore[]>(() => loadScoreHistory());
  const runIdRef = useRef<string>(createRunId());

  useEffect(() => {
    soundEngine.setMuted(!settings.soundEnabled);
    hapticEngine.setEnabled(settings.hapticsEnabled);
  }, [settings.soundEnabled, settings.hapticsEnabled]);

  useEffect(() => {
    return consoleLogger.subscribe((entries) => {
      let count = 0;
      for (const e of entries) {
        if (e.level === 'error') count++;
      }
      setErrorCount(count);
    });
  }, []);

  const handleToggleDevMode = () => {
    setDevMode((prev) => {
      const next = !prev;
      if (!next && (currentTab === 'briefing' || currentTab === 'export' || currentTab === 'console')) {
        setCurrentTab('game');
      }
      return next;
    });
  };

  const targetYear = getTargetYear(settings.totalRounds);
  const game = usePensionGame(settings.totalRounds, settings.showTurnFeedbackModal);
  const diffConfig = getDifficultyConfig(game.difficulty);

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    const next = saveSettings({ ...settings, ...patch });
    if (patch.soundEnabled !== undefined) {
      soundEngine.setMuted(!next.soundEnabled);
      if (next.soundEnabled) soundEngine.playClick();
    }
    if (patch.hapticsEnabled !== undefined) {
      hapticEngine.setEnabled(next.hapticsEnabled);
    }
    setSettings(next);
  };

  const handleResetSettings = () => {
    const defaults = resetSettings();
    soundEngine.setMuted(!defaults.soundEnabled);
    hapticEngine.setEnabled(defaults.hapticsEnabled);
    setSettings(defaults);
  };

  // Laufende und abgeschlossene Scores automatisch für den nächsten Boot speichern
  useEffect(() => {
    if (game.macro.year <= 2026 && game.gameStatus === 'playing') return;
    const entry: SavedRunScore = {
      id: runIdRef.current,
      updatedAt: new Date().toISOString(),
      difficulty: game.difficulty,
      status: game.gameStatus,
      year: game.macro.year,
      score: game.metrics.score,
      contributionRate: game.macro.contributionRate,
      pensionLevel: game.macro.pensionLevel,
      generationCapitalFund: game.macro.generationCapitalFund,
      awardTier:
        game.gameStatus === 'victory'
          ? calculateAwardTier(game.macro, game.metrics)
          : undefined,
      totalRounds: settings.totalRounds,
      targetYear,
    };
    setScoreHistory(upsertRunScore(entry));
  }, [game.difficulty, game.gameStatus, game.macro, game.metrics, settings.totalRounds, targetYear]);

  const handleRestartWithNewRun = () => {
    runIdRef.current = createRunId();
    game.handleRestartGame();
  };

  const handleDifficultyChangeWithNewRun = (newDiff: DifficultyLevel) => {
    if (newDiff !== game.difficulty) {
      runIdRef.current = createRunId();
    }
    game.handleDifficultyChange(newDiff);
  };

  const handleStartFromWelcome = () => {
    setTutorialActive(false);
    setCurrentTab('game');
    setShowWelcome(false);
  };

  const handleStartTutorial = () => {
    if (game.gameStatus !== 'playing' || game.macro.year > 2026) {
      handleRestartWithNewRun();
    }
    setCurrentTab('game');
    setTutorialActive(true);
    setShowWelcome(false);
  };

  const handleClearScores = () => {
    setScoreHistory(clearScoreHistory());
  };

  return (
    <div className="min-h-screen bg-black text-[#f5f5f7] flex flex-col font-sans selection:bg-amber-400 selection:text-black">
      {!showWelcome && (
        <Navbar
          currentTab={currentTab}
          onSelectTab={(tab) => {
            if (tab !== 'game') {
              setTutorialActive(false);
            }
            setCurrentTab(tab);
          }}
          onOpenWelcome={() => {
            setTutorialActive(false);
            setShowWelcome(true);
          }}
          currentYear={game.macro.year}
          devMode={devMode}
          onToggleDevMode={handleToggleDevMode}
          score={game.metrics.score}
          errorCount={errorCount}
          soundEnabled={settings.soundEnabled}
          onToggleSound={() => handleUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          onOpenSettings={() => setShowSettingsModal(true)}
        />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {showWelcome ? (
          <WelcomeScreen
            scores={scoreHistory}
            targetYear={targetYear}
            onStartGame={handleStartFromWelcome}
            onStartTutorial={handleStartTutorial}
            onClearScores={handleClearScores}
          />
        ) : (
          <>
            {currentTab === 'game' && (
              <GameChallengeScreen
                macro={game.macro}
                history={game.history}
                metrics={game.metrics}
                gameStatus={game.gameStatus}
                gameOverReason={game.gameOverReason}
                currentDilemma={game.currentDilemma}
                lastFeedback={game.lastFeedback}
                onSelectDilemmaOption={game.handleSelectDilemmaOption}
                cards={game.cards}
                playedCardIds={game.playedCardIds}
                onPlayCard={game.handlePlayCard}
                onRestartGame={handleRestartWithNewRun}
                difficulty={game.difficulty}
                onDifficultyChange={handleDifficultyChangeWithNewRun}
                devMode={devMode}
                extraCreditMrd={game.modifiers.extraCapitalCreditMrd}
                onExtraCreditChange={game.setExtraCreditMrd}
                retirementShiftMonths={game.modifiers.retirementShiftMonths}
                onRetirementShiftChange={game.setRetirementShiftMonths}
                forceHaltelinie={game.modifiers.forceHaltelinie48}
                onToggleHaltelinie={game.toggleHaltelinie}
                tutorialActive={tutorialActive}
                onFinishTutorial={() => setTutorialActive(false)}
                totalRounds={settings.totalRounds}
                targetYear={targetYear}
                showTurnFeedbackModal={settings.showTurnFeedbackModal}
                lastTurnSummary={game.lastTurnSummary}
                onDismissTurnSummary={game.clearLastTurnSummary}
                onSetShowTurnFeedbackModal={(show) =>
                  handleUpdateSettings({ showTurnFeedbackModal: show })
                }
              />
            )}

            {currentTab === 'citizen' && <CitizenSimulation macro={game.macro} />}

            {currentTab === 'rules' && <RulesMissionView targetYear={targetYear} />}

            {devMode && currentTab === 'briefing' && <DesignerAssetExplorer />}

            {devMode && currentTab === 'export' && <PlatformExportHub />}

            {devMode && currentTab === 'console' && <ConsoleLogOverlayTab />}
          </>
        )}
      </main>

      <SettingsModal
        open={showSettingsModal}
        settings={settings}
        currentYear={game.macro.year}
        onClose={() => setShowSettingsModal(false)}
        onUpdateSettings={handleUpdateSettings}
        onResetDefaults={handleResetSettings}
        onRestartCampaign={handleRestartWithNewRun}
      />

      <ToastBanner toasts={game.toasts} onDismiss={game.dismissToast} />

      <footer className="border-t border-white/10 py-5 px-6 text-xs text-[#86868b] flex flex-col sm:flex-row justify-between items-center gap-3 max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <span className="font-semibold text-white">Generation Zukunft</span>
          <span aria-hidden="true" className="h-3 w-px bg-white/15" />
          <span>Bundeswettbewerb econo=me</span>
          <span aria-hidden="true" className="h-3 w-px bg-white/15" />
          <span>Rente gut, alles gut?</span>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#8e8e93]">
          <span>
            Modus: <strong className="text-amber-400">{diffConfig.label}</strong>
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-white/15" />
          <a
            href="https://github.com/Appligamer/rentenreform_game_JAG"
            target="_blank"
            rel="noreferrer"
            className="hover:text-amber-400 transition-colors font-mono"
          >
            GitHub: rentenreform_game_JAG
          </a>
        </div>
      </footer>
    </div>
  );
}
