import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Coins,
  Heart,
  Play,
  Shield,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { SavedRunScore } from '../utils/scoreHistory';
import { hapticEngine } from '../utils/haptics';

interface WelcomeScreenProps {
  scores: SavedRunScore[];
  targetYear?: number;
  onStartGame: () => void;
  onStartTutorial: () => void;
  onClearScores: () => void;
}

function formatRunDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function getDifficultyLabel(diff: SavedRunScore['difficulty']): string {
  if (diff === 'hardcore') return 'Hardcore';
  if (diff === 'hard') return 'Schwer';
  return 'Normal';
}

function getStatusText(entry: SavedRunScore): { label: string; colorClass: string } {
  const goalYear = entry.targetYear ?? 2045;
  if (entry.status === 'victory') {
    const tier =
      entry.awardTier === 'gold'
        ? 'Gold'
        : entry.awardTier === 'silver'
        ? 'Silber'
        : 'Bronze';
    return { label: `Sieg ${goalYear} (${tier})`, colorClass: 'text-emerald-400' };
  }
  if (entry.status === 'game_over') {
    return { label: `Gescheitert (${entry.year})`, colorClass: 'text-rose-400' };
  }
  return { label: `Stand Jahr ${entry.year}`, colorClass: 'text-amber-400' };
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  scores,
  targetYear = 2045,
  onStartGame,
  onStartTutorial,
  onClearScores,
}) => {
  const bestScore = scores.reduce((max, s) => (s.score > max ? s.score : max), 0);
  const victoryCount = scores.filter((s) => s.status === 'victory').length;

  return (
    <div className="py-4 sm:py-8 space-y-6 max-w-4xl mx-auto">
      <section className="p-6 sm:p-10 rounded-2xl apple-glass space-y-7">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#86868b]">
            <span className="text-amber-400 font-semibold">Generation Zukunft</span>
            <span aria-hidden="true" className="h-3 w-px bg-white/15" />
            <span>Bundeswettbewerb econo=me</span>
            <span aria-hidden="true" className="h-3 w-px bg-white/15" />
            <span>Rente gut, alles gut?</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance">
            Willkommen zur Renten-Simulation
          </h1>

          <p className="text-sm sm:text-base text-[#a1a1a6] max-w-2xl leading-relaxed">
            Steuere die deutsche Rentenversicherung von{' '}
            <strong className="text-white">2026 bis {targetYear}</strong>. Halte Beitragssatz, Rentenniveau
            und Rücklage im Gleichgewicht.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              hapticEngine.medium();
              onStartGame();
            }}
            className="group p-6 rounded-2xl bg-amber-400 text-black hover:bg-amber-300 transition-colors duration-150 text-left flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-11 h-11 rounded-xl bg-black/15 flex items-center justify-center">
                <Play className="w-5 h-5 fill-current" />
              </div>
              <ArrowRight className="w-5 h-5 transition-transform duration-150 group-hover:translate-x-1" />
            </div>
            <div className="space-y-1">
              <div className="text-xl font-extrabold tracking-tight">Direkt starten</div>
              <p className="text-xs font-medium text-black/80 leading-relaxed">
                Sofort ins reguläre Spiel einsteigen und die erste Entscheidung für 2026 treffen.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticEngine.light();
              onStartTutorial();
            }}
            className="group p-6 rounded-2xl bg-black/60 border border-white/15 hover:border-amber-400/50 hover:bg-black/80 text-white transition-colors duration-150 text-left flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center text-amber-400">
                <BookOpen className="w-5 h-5" />
              </div>
              <ArrowRight className="w-5 h-5 text-[#86868b] group-hover:text-amber-400 transition-transform duration-150 group-hover:translate-x-1" />
            </div>
            <div className="space-y-1">
              <div className="text-xl font-extrabold tracking-tight">Live-Tutorial starten</div>
              <p className="text-xs text-[#a1a1a6] leading-relaxed">
                Alle Funktionen Schritt für Schritt auf dem Spielfeld kennenlernen und direkt in Runde 1 wechseln.
              </p>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10 text-xs">
          <div className="flex items-center gap-2 text-[#a1a1a6]">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Beitragssatz bremsen</span>
          </div>
          <div className="flex items-center gap-2 text-[#a1a1a6]">
            <Heart className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Rentenniveau sichern</span>
          </div>
          <div className="flex items-center gap-2 text-[#a1a1a6]">
            <Shield className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Rücklage schützen</span>
          </div>
          <div className="flex items-center gap-2 text-[#a1a1a6]">
            <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Aktienrente aufbauen</span>
          </div>
        </div>
      </section>

      <section className="p-6 rounded-2xl apple-glass space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-bold text-white">Bisherige Scores</h2>
          </div>

          {scores.length > 0 && (
            <button
              type="button"
              onClick={() => {
                hapticEngine.warning();
                onClearScores();
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#86868b] hover:text-rose-400 transition-colors duration-150 cursor-pointer rounded-md px-1.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Verlauf löschen</span>
            </button>
          )}
        </div>

        {scores.length === 0 ? (
          <p className="text-xs text-[#86868b] leading-relaxed">
            Noch keine gespeicherten Durchgänge vorhanden. Nach der ersten Runde erscheinen deine Ergebnisse automatisch hier.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3.5 rounded-xl bg-amber-400/[0.06] border border-amber-400/25">
                <div className="text-amber-300/80 text-[11px]">Bester Score</div>
                <div className="text-lg font-extrabold text-amber-400 mt-0.5">{bestScore}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[#86868b] text-[11px]">Durchgänge</div>
                <div className="text-lg font-extrabold text-white mt-0.5">{scores.length}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[#86868b] text-[11px]">Siege</div>
                <div className="text-lg font-extrabold text-emerald-400 mt-0.5">{victoryCount}</div>
              </div>
            </div>

            <div className="divide-y divide-white/10 rounded-xl bg-black/40 border border-white/10 overflow-hidden">
              {scores.slice(0, 8).map((entry) => {
                const statusInfo = getStatusText(entry);
                return (
                  <div
                    key={entry.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 font-semibold">
                        <span className={statusInfo.colorClass}>{statusInfo.label}</span>
                        <span aria-hidden="true" className="h-3 w-px bg-white/15" />
                        <span className="text-white">Modus {getDifficultyLabel(entry.difficulty)}</span>
                        {entry.updatedAt && (
                          <>
                            <span aria-hidden="true" className="h-3 w-px bg-white/15" />
                            <span className="text-[#86868b] font-normal font-mono tabular-nums">
                              {formatRunDate(entry.updatedAt)}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#86868b] font-mono tabular-nums">
                        <span>Beitrag {entry.contributionRate.toFixed(1)} %</span>
                        <span>Rentenniveau {entry.pensionLevel.toFixed(1)} %</span>
                        <span>Fonds {entry.generationCapitalFund.toFixed(0)} Mrd. €</span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                      <span className="text-[11px] text-[#86868b] mr-1.5">
                        Score{entry.totalRounds ? ` (${entry.totalRounds} Rd.)` : ''}
                      </span>
                      <strong className="text-base text-amber-400">{entry.score}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
