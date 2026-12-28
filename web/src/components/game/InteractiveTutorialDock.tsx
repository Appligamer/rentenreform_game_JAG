import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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

interface TutorialTourStep {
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
    headline: 'Jahr 2026 bis 2045: Kapital & Zielkorridor',
    description:
      'Jede Runde entspricht einem Haushaltsjahr. Oben stehen Politisches Kapital, die gültigen Grenzen und der Schwierigkeitsgrad.',
    hint: 'Kapital regeneriert pro Runde leicht; hebe Reserven für Krisenjahre auf.',
    icon: <Compass className="w-4 h-4 text-amber-400" />,
  },
  {
    zone: 'gauges',
    title: 'Die 4 Vitalwert-Ringe',
    headline: 'Beitrag, Rentenniveau, Rücklage & Aktienfonds',
    description:
      'Die vier Ringe zeigen die aktuelle Stabilität des Rentensystems. Bei Verstoß gegen Beitrags- oder Rücklagen-Grenzen endet die Kampagne.',
    hint: 'Ab 2035 dämpfen Erträge aus dem Generationenkapital den Beitragssatz.',
    icon: <Activity className="w-4 h-4 text-sky-400" />,
  },
  {
    zone: 'dilemma',
    title: 'Jahres-Dilemma',
    headline: 'Deine jährliche Hauptentscheidung',
    description:
      'Wähle pro Jahr eine Option. Eine Basis-Option kostet 0 Kapital; tiefere Reformen verlangen Kapital, zeigen ihre Wirkung aber vorab.',
    hint: 'Mit Klick auf eine Option schließt du das Jahr ab.',
    icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
  },
  {
    zone: 'cards',
    title: 'Reformkarten',
    headline: 'Dauerhafte Gesetze bis 2045',
    description:
      'Strategische Karten wirken dauerhaft über die folgenden Jahre. Über die Tabs filterst du nach Aktienfonds, Systemreform und Vorsorge.',
    hint: 'Karten kannst du vor der Jahres-Entscheidung aktivieren.',
    icon: <Layers className="w-4 h-4 text-emerald-400" />,
  },
  {
    zone: 'chart',
    title: 'Langzeit-Prognose',
    headline: 'Entwicklungskurve bis 2045',
    description:
      'Verfolge Beitragssatz, Rentenniveau und Fondsaufbau über die Jahre. Beende die Tour, um direkt in Runde 2026 zu starten.',
    hint: 'Ziel: Innerhalb des Korridors das Jahr 2045 erreichen.',
    icon: <BarChart3 className="w-4 h-4 text-amber-400" />,
  },
];

interface InteractiveTutorialDockProps {
  active: boolean;
  stepIndex: number;
  targetYear?: number;
  onSelectStep: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onFinish: () => void;
}

const DOCK_FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/75';

export const InteractiveTutorialDock: React.FC<InteractiveTutorialDockProps> = ({
  active,
  stepIndex,
  targetYear = 2045,
  onSelectStep,
  onNext,
  onPrev,
  onFinish,
}) => {
  const rawStep = TUTORIAL_TOUR_STEPS[stepIndex] ?? TUTORIAL_TOUR_STEPS[0];
  const yearText = String(targetYear);
  const step: TutorialTourStep = {
    ...rawStep,
    headline: rawStep.headline.replace(/2045/g, yearText),
    hint: rawStep.hint.replace(/2045/g, yearText),
  };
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
    <AnimatePresence>
      {active && (
          <motion.aside
            aria-label="Interaktives Spiel-Tutorial"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-3 sm:bottom-5 z-50 px-3 sm:px-6 pointer-events-none"
          >
            <div className="max-w-3xl mx-auto pointer-events-auto rounded-2xl bg-[#161617]/95 backdrop-blur-xl border border-amber-400/35 shadow-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-amber-400/10 border border-amber-400/25 flex items-center justify-center shrink-0">
                    {step.icon}
                  </span>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#86868b] truncate">
                    <span className="text-amber-400 font-semibold tabular-nums whitespace-nowrap">
                      Schritt {stepIndex + 1} / {TUTORIAL_TOUR_STEPS.length}
                    </span>
                    <span aria-hidden="true" className="h-3 w-px bg-white/15 shrink-0" />
                    <span className="text-white font-semibold truncate">{step.title}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    hapticEngine.light();
                    onFinish();
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#86868b] hover:text-white hover:bg-white/5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${DOCK_FOCUS}`}
                >
                  <span>Überspringen</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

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
                      className={`py-1 cursor-pointer group rounded-md ${DOCK_FOCUS}`}
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-colors duration-150 ${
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

              <AnimatePresence mode="wait">
                <motion.div
                  key={step.zone}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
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

              <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={() => {
                    hapticEngine.selection();
                    onPrev();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 ${DOCK_FOCUS} ${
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
                    className={`px-5 py-2.5 rounded-xl bg-amber-400 text-black text-xs sm:text-sm font-extrabold hover:bg-amber-300 transition-colors duration-150 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${DOCK_FOCUS}`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Runde 1 starten</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      hapticEngine.selection();
                      onNext();
                    }}
                    className={`px-5 py-2.5 rounded-xl bg-amber-400 text-black text-xs sm:text-sm font-extrabold hover:bg-amber-300 transition-colors duration-150 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${DOCK_FOCUS}`}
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
  );
};
