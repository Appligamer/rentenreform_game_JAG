import React, { useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Compass,
  Layers,
  Play,
  X,
} from 'lucide-react';
import { hapticEngine } from '../../utils/haptics';

export type TutorialZoneId = 'hud' | 'gauges' | 'dilemma' | 'cards' | 'chart';

export interface TutorialTourStep {
  zone: TutorialZoneId;
  title: string;
  headline: string;
  description: string;
  hint: string;
  icon: React.ReactNode;
}

export const TUTORIAL_TOUR_STEPS: TutorialTourStep[] = [
  {
    zone: 'hud',
    title: 'Steuerzentrale',
    headline: 'Jahr 2026 bis 2045 · Kapital & Zielkorridor',
    description:
      'Jede Runde steht für ein Haushaltsjahr. Oben siehst du dein Politisches Kapital für Reformen, die aktuellen Grenzen und kannst jederzeit den Schwierigkeitsgrad anpassen.',
    hint: 'Kapital wächst jede Runde leicht nach — spare dir Reserven für Krisenjahre.',
    icon: <Compass className="w-4 h-4 text-amber-400" />,
  },
  {
    zone: 'gauges',
    title: 'Die 4 Vitalwert-Ringe',
    headline: 'Beitrag, Rentenniveau, Rücklage & Aktienfonds',
    description:
      'Diese vier Ringe zeigen live, wie stabil das Rentensystem ist. Überschreitest du Beitragssatz- oder Rücklagen-Grenzen, endet die Simulation sofort.',
    hint: 'Ab 2035 dämpfen die Erträge des Generationenkapitals den Beitragssatz automatisch.',
    icon: <Activity className="w-4 h-4 text-sky-400" />,
  },
  {
    zone: 'dilemma',
    title: 'Jahres-Dilemma',
    headline: 'Deine jährliche politische Hauptentscheidung',
    description:
      'Pro Jahr entscheidest du dich für eine Option. Eine Basis-Option kostet immer 0 Kapital; stärkere Reformschritte kosten Politisches Kapital, zeigen aber alle Effekte vorab an.',
    hint: 'Mit Klick auf eine Option beschließt du das Jahr und springst ins nächste.',
    icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
  },
  {
    zone: 'cards',
    title: 'Reformkarten',
    headline: 'Dauerhafte Gesetze bis zum Zieljahr 2045',
    description:
      'Strategische Karten wirken langfristig über alle kommenden Jahre hinweg. Über die Filter-Tabs wechselst du schnell zwischen Aktienfonds, Systemreform und Vorsorge.',
    hint: 'Karten kannst du zusätzlich vor deiner Jahres-Entscheidung ausspielen.',
    icon: <Layers className="w-4 h-4 text-emerald-400" />,
  },
  {
    zone: 'chart',
    title: 'Langzeit-Prognose',
    headline: 'Entwicklungskurve bis 2045 — bereit für Runde 1',
    description:
      'Hier verfolgst du Beitragssatz, Rentenniveau und Fondsaufbau über die Jahre. Beende die Tour — alle Hinweise blenden sich nahtlos aus und du startest direkt in Jahr 2026.',
    hint: 'Ziel: Sicher innerhalb des Korridors das Jahr 2045 erreichen.',
    icon: <BarChart3 className="w-4 h-4 text-amber-400" />,
  },
];

interface InteractiveTutorialDockProps {
  active: boolean;
  stepIndex: number;
  onSelectStep: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onFinish: () => void;
}

export const InteractiveTutorialDock: React.FC<InteractiveTutorialDockProps> = ({
  active,
  stepIndex,
  onSelectStep,
  onNext,
  onPrev,
  onFinish,
}) => {
  const step = TUTORIAL_TOUR_STEPS[stepIndex] ?? TUTORIAL_TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_TOUR_STEPS.length - 1;

  useEffect(() => {
    if (!active) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        hapticEngine.light();
        onFinish();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (isLast) {
          hapticEngine.medium();
          onFinish();
        } else {
          hapticEngine.selection();
          onNext();
        }
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        e.preventDefault();
        hapticEngine.selection();
        onPrev();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [active, isFirst, isLast, onFinish, onNext, onPrev]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {active && (
          <motion.aside
            aria-label="Interaktives Spiel-Tutorial"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-3 sm:bottom-5 z-50 px-3 sm:px-6 pointer-events-none"
          >
            <div className="max-w-3xl mx-auto pointer-events-auto rounded-2xl bg-[#161617]/95 backdrop-blur-xl border border-amber-400/35 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-4 sm:p-5 space-y-3.5">
              {/* Kopfzeile mit Fortschritt und Überspringen */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-amber-400/10 border border-amber-400/25 flex items-center justify-center shrink-0">
                    {step.icon}
                  </span>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#86868b] truncate">
                    <span className="text-amber-400 font-semibold tabular-nums whitespace-nowrap">
                      Schritt {stepIndex + 1} / {TUTORIAL_TOUR_STEPS.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-white font-semibold truncate">{step.title}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    hapticEngine.light();
                    onFinish();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#86868b] hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Überspringen</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Klickbare Fortschritts-Segmente */}
              <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Tutorial-Schritte">
                {TUTORIAL_TOUR_STEPS.map((item, idx) => {
                  const isCurrent = idx === stepIndex;
                  const isVisited = idx < stepIndex;
                  return (
                    <button
                      key={item.zone}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-label={`Schritt ${idx + 1}: ${item.title}`}
                      onClick={() => {
                        hapticEngine.selection();
                        onSelectStep(idx);
                      }}
                      className="py-1 cursor-pointer group"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-colors duration-300 ${
                          isCurrent
                            ? 'bg-amber-400'
                            : isVisited
                            ? 'bg-amber-400/45 group-hover:bg-amber-400/70'
                            : 'bg-white/15 group-hover:bg-white/30'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Animierter Schritt-Text */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.zone}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-1.5"
                >
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight text-balance">
                    {step.headline}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#c7c7cc] leading-relaxed">
                    {step.description}
                  </p>
                  <p className="text-xs text-amber-300/90 font-medium">{step.hint}</p>
                </motion.div>
              </AnimatePresence>

              {/* Navigationsleiste */}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={() => {
                    hapticEngine.selection();
                    onPrev();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    isFirst
                      ? 'text-[#52525b] bg-white/5 border border-white/5 cursor-not-allowed'
                      : 'text-white bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Zurück</span>
                </button>

                {isLast ? (
                  <button
                    type="button"
                    onClick={() => {
                      hapticEngine.success();
                      onFinish();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 text-black text-xs sm:text-sm font-extrabold hover:bg-amber-300 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Runde 1 nahtlos starten</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      hapticEngine.selection();
                      onNext();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 text-black text-xs sm:text-sm font-extrabold hover:bg-amber-300 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Weiter</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
