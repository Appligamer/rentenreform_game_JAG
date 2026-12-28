import React, { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Heart,
  Info,
  X,
  Zap,
} from 'lucide-react';
import { TurnSummary } from '../../types';

interface TurnFeedbackModalProps {
  summary: TurnSummary | null;
  showFuturePopups: boolean;
  onContinue: () => void;
  onSetShowFuturePopups: (show: boolean) => void;
}

function formatNumber(value: number, decimals: number): string {
  return value.toLocaleString('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatSigned(value: number, decimals: number, unit: string = ''): string {
  const epsilon = Math.pow(10, -(decimals + 1));
  const absFormatted = formatNumber(Math.abs(value), decimals);
  const sign = value > epsilon ? '+' : value < -epsilon ? '-' : '';
  return `${sign}${absFormatted}${unit ? ` ${unit}` : ''}`;
}

function formatValue(value: number, decimals: number, unit: string = ''): string {
  return `${formatNumber(value, decimals)}${unit ? ` ${unit}` : ''}`;
}

interface PopulationReaction {
  moodLabel: string;
  moodClass: string;
  barColor: string;
  reason: string;
}

function getYouthReaction(summary: TurnSummary): PopulationReaction {
  const level = summary.nextMetrics.youthSatisfaction;
  const delta = summary.nextMetrics.youthSatisfaction - summary.prevMetrics.youthSatisfaction;
  const rateDelta = summary.nextMacro.contributionRate - summary.prevMacro.contributionRate;
  const fundDelta =
    summary.nextMacro.generationCapitalFund - summary.prevMacro.generationCapitalFund;

  let moodLabel = 'Zustimmend';
  let moodClass = 'text-emerald-400';
  let barColor = '#34d399';

  if (level < 25) {
    moodLabel = 'Aufgebracht';
    moodClass = 'text-rose-400';
    barColor = '#fb7185';
  } else if (level < 45 || delta <= -8) {
    moodLabel = 'Verärgert';
    moodClass = 'text-rose-400';
    barColor = '#fb7185';
  } else if (level < 60 || delta <= -3) {
    moodLabel = 'Skeptisch';
    moodClass = 'text-amber-400';
    barColor = '#fbbf24';
  } else if (level >= 75 && delta >= 0) {
    moodLabel = 'Zufrieden';
    moodClass = 'text-emerald-400';
    barColor = '#34d399';
  } else if (delta > 0) {
    moodLabel = 'Erleichtert';
    moodClass = 'text-emerald-400';
    barColor = '#34d399';
  } else {
    moodLabel = 'Abwartend';
    moodClass = 'text-[#a1a1a6]';
    barColor = '#a1a1a6';
  }

  let reason: string;
  if (delta <= -8 || rateDelta >= 0.4) {
    reason =
      'Höhere Abgaben drücken spürbar auf das Nettoeinkommen und lösen deutliche Kritik unter Erwerbstätigen aus.';
  } else if (delta <= -3 || rateDelta >= 0.15) {
    reason =
      'Der steigende Beitragssatz oder die Reformrichtung sorgt für spürbaren Gegenwind bei der jüngeren Generation.';
  } else if (delta >= 5 && rateDelta <= -0.1) {
    reason =
      'Die Entlastung beim Beitragssatz und langfristige Perspektiven kommen bei Beitragszahlern sehr gut an.';
  } else if (delta >= 3 || (fundDelta >= 15 && rateDelta <= 0.05)) {
    reason =
      'Der Ausbau der Kapitaldeckung und ein stabilerer Ausblick stärken das Vertrauen in den Generationenvertrag.';
  } else if (delta > 0) {
    reason =
      'Die Entscheidung wird von Erwerbstätigen überwiegend positiv aufgenommen.';
  } else if (delta < 0) {
    reason =
      'Leichte Sorgen vor steigender Beitragslast dämpfen die Stimmung bei jungen Zahlerinnen und Zahlern.';
  } else {
    reason =
      'Die Stimmung unter Erwerbstätigen bleibt in diesem Jahr weitgehend stabil.';
  }

  return { moodLabel, moodClass, barColor, reason };
}

function getRetireeReaction(summary: TurnSummary): PopulationReaction {
  const level = summary.nextMetrics.retireeSatisfaction;
  const delta = summary.nextMetrics.retireeSatisfaction - summary.prevMetrics.retireeSatisfaction;
  const levelDelta = summary.nextMacro.pensionLevel - summary.prevMacro.pensionLevel;

  let moodLabel = 'Zustimmend';
  let moodClass = 'text-emerald-400';
  let barColor = '#34d399';

  if (level < 25) {
    moodLabel = 'Alarmiert';
    moodClass = 'text-rose-400';
    barColor = '#fb7185';
  } else if (level < 45 || delta <= -8) {
    moodLabel = 'Verärgert';
    moodClass = 'text-rose-400';
    barColor = '#fb7185';
  } else if (level < 60 || delta <= -3) {
    moodLabel = 'Verunsichert';
    moodClass = 'text-amber-400';
    barColor = '#fbbf24';
  } else if (level >= 75 && delta >= 0) {
    moodLabel = 'Zufrieden';
    moodClass = 'text-emerald-400';
    barColor = '#34d399';
  } else if (delta > 0) {
    moodLabel = 'Beruhigt';
    moodClass = 'text-emerald-400';
    barColor = '#34d399';
  } else {
    moodLabel = 'Abwartend';
    moodClass = 'text-[#a1a1a6]';
    barColor = '#a1a1a6';
  }

  let reason: string;
  if (delta <= -8 || levelDelta <= -0.4) {
    reason =
      'Einschnitte beim Rentenniveau oder spätere Renteneintritte lösen deutlichen Protest bei Seniorinnen und Senioren aus.';
  } else if (delta <= -3 || levelDelta <= -0.15) {
    reason =
      'Das sinkende Sicherheitsniveau sorgt für spürbare Zweifel an der Verlässlichkeit der Rentenzusagen.';
  } else if (delta >= 5 || levelDelta >= 0.2) {
    reason =
      'Die Absicherung des Rentenniveaus stärkt das Vertrauen älterer Jahrgänge deutlich.';
  } else if (delta > 0) {
    reason =
      'Seniorinnen und Senioren werten den Kurs als verlässliches Signal für stabile Renten.';
  } else if (delta < 0) {
    reason =
      'Leichte Unsicherheit über die künftige Kaufkraft drückt minimal auf das Vertrauen im Ruhestand.';
  } else {
    reason =
      'Das Vertrauen in die gesetzliche Rente bleibt in diesem Jahr unverändert.';
  }

  return { moodLabel, moodClass, barColor, reason };
}

function buildImpactNotes(summary: TurnSummary): string[] {
  const notes: string[] = [];
  const rateDelta = summary.nextMacro.contributionRate - summary.prevMacro.contributionRate;
  const fundDelta =
    summary.nextMacro.generationCapitalFund - summary.prevMacro.generationCapitalFund;
  const reserveDelta = summary.nextMetrics.reserveMonths - summary.prevMetrics.reserveMonths;

  if (summary.toYear >= 2030 && summary.toYear <= 2039) {
    notes.push(
      'Die Boomer-Welle erhöht den Ausgabendruck auf die Rentenkasse und zehrt spürbar an der Rücklage.'
    );
  }

  if (summary.nextMacro.fundPayoutToGRV > 0) {
    notes.push(
      `Das Generationenkapital entlastet die Rentenkasse in diesem Jahr mit ${formatValue(
        summary.nextMacro.fundPayoutToGRV,
        1,
        'Mrd. €'
      )}.`
    );
  } else if (fundDelta >= 15) {
    notes.push(
      'Der deutliche Zuwachs im Generationenkapital stärkt den Puffer für die Auszahlungsphase ab 2035.'
    );
  }

  if (rateDelta >= 0.4) {
    notes.push(
      'Der spürbare Anstieg des Beitragssatzes verschärft die Debatte um die Abgabenlast.'
    );
  } else if (rateDelta <= -0.2) {
    notes.push(
      'Die Entlastung beim Beitragssatz verschafft den laufenden Haushalten finanziellen Spielraum.'
    );
  }

  if (reserveDelta <= -0.18) {
    notes.push(
      'Die Nachhaltigkeitsrücklage schrumpft deutlich. Behalte den Puffer für kommende Engpässe im Blick.'
    );
  }

  if (notes.length === 0) {
    notes.push(
      'Die übrigen Kennzahlen entwickeln sich im Rahmen der demografischen und wirtschaftlichen Ausgangslage.'
    );
  }

  return notes.slice(0, 3);
}

interface PopulationCardProps {
  title: string;
  icon: React.ReactNode;
  value: number;
  prevValue: number;
  reaction: PopulationReaction;
}

const PopulationReactionCard: React.FC<PopulationCardProps> = ({
  title,
  icon,
  value,
  prevValue,
  reaction,
}) => {
  const delta = value - prevValue;
  const clampedValue = Math.max(0, Math.min(100, value));
  const deltaClass =
    delta > 0
      ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25'
      : delta < 0
      ? 'text-rose-400 bg-rose-400/10 border-rose-400/25'
      : 'text-[#a1a1a6] bg-white/5 border-white/10';

  return (
    <div className="p-4 rounded-xl bg-black/45 border border-white/10 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <span className="text-xs font-semibold text-[#f5f5f7] leading-snug">{title}</span>
        </div>
        <span
          className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold tabular-nums shrink-0 ${deltaClass}`}
        >
          {formatSigned(delta, 0)} Pkt.
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className={`font-semibold ${reaction.moodClass}`}>{reaction.moodLabel}</span>
          <span className="font-mono tabular-nums text-[#f5f5f7]">
            <strong>{formatNumber(value, 0)}</strong>
            <span className="text-[#86868b]"> / 100</span>
          </span>
        </div>

        <svg
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="w-full h-1.5 rounded-full overflow-hidden block"
        >
          <rect x="0" y="0" width="100" height="6" rx="3" fill="rgba(255,255,255,0.1)" />
          <rect x="0" y="0" width={clampedValue} height="6" rx="3" fill={reaction.barColor} />
        </svg>
      </div>

      <p className="text-[11px] text-[#a1a1a6] leading-relaxed">{reaction.reason}</p>
    </div>
  );
};

interface MetricCardProps {
  label: string;
  prevText: string;
  nextText: string;
  deltaText: string;
  tone: 'good' | 'bad' | 'neutral';
}

const MetricDeltaCard: React.FC<MetricCardProps> = ({
  label,
  prevText,
  nextText,
  deltaText,
  tone,
}) => {
  const deltaClass =
    tone === 'good'
      ? 'text-emerald-400'
      : tone === 'bad'
      ? 'text-rose-400'
      : 'text-[#a1a1a6]';

  return (
    <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#86868b] leading-tight">{label}</span>
        <span className={`text-[11px] font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${deltaClass}`}>
          {deltaText}
        </span>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 font-mono tabular-nums">
        <span className="text-base font-bold text-[#f5f5f7] whitespace-nowrap">{nextText}</span>
        <span className="text-[11px] text-[#86868b] whitespace-nowrap">
          Vorher {prevText}
        </span>
      </div>
    </div>
  );
};

export const TurnFeedbackModal: React.FC<TurnFeedbackModalProps> = ({
  summary,
  showFuturePopups,
  onContinue,
  onSetShowFuturePopups,
}) => {
  useEffect(() => {
    if (!summary) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [summary, onContinue]);

  if (!summary) return null;

  const { prevMacro, nextMacro, prevMetrics, nextMetrics, feedback } = summary;
  const currentRound = Math.max(1, nextMacro.year - 2026);
  const impactNotes = buildImpactNotes(summary);
  const youthReaction = getYouthReaction(summary);
  const retireeReaction = getRetireeReaction(summary);

  const rateDelta = nextMacro.contributionRate - prevMacro.contributionRate;
  const levelDelta = nextMacro.pensionLevel - prevMacro.pensionLevel;
  const fundDelta = nextMacro.generationCapitalFund - prevMacro.generationCapitalFund;
  const reserveDelta = nextMetrics.reserveMonths - prevMetrics.reserveMonths;
  const capitalDelta = nextMetrics.politicalCapital - prevMetrics.politicalCapital;

  const headerAccent =
    feedback.severity === 'warning'
      ? {
          icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
          label: 'Warnhinweis',
          labelClass: 'text-amber-400',
          borderClass: 'border-amber-400/35',
        }
      : feedback.severity === 'positive'
      ? {
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
          label: 'Positive Entwicklung',
          labelClass: 'text-emerald-400',
          borderClass: 'border-emerald-400/35',
        }
      : {
          icon: <Info className="w-4 h-4 text-sky-400 shrink-0" />,
          label: 'Runden-Auswertung',
          labelClass: 'text-sky-400',
          borderClass: 'border-white/15',
        };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="turn-feedback-title"
      onClick={onContinue}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-2xl bg-[#161617] border ${headerAccent.borderClass} text-left shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="space-y-1 min-w-0">
            <div
              className={`flex flex-wrap items-center gap-2 text-xs font-mono font-semibold ${headerAccent.labelClass}`}
            >
              <span className="inline-flex items-center gap-1.5">
                {headerAccent.icon}
                <span>{headerAccent.label}</span>
              </span>
              <span aria-hidden="true" className="h-3 w-px bg-white/15" />
              <span className="text-[#a1a1a6] tabular-nums">
                Runde {currentRound} / {summary.totalRounds}
              </span>
            </div>
            <h2
              id="turn-feedback-title"
              className="text-base sm:text-lg font-bold text-[#f5f5f7] leading-snug"
            >
              Auswertung {summary.fromYear} (weiter in {summary.toYear})
            </h2>
            <p className="text-xs text-[#86868b] leading-relaxed">{summary.optionLabel}</p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            aria-label="Rückmeldung schließen"
            className="p-1.5 rounded-lg text-[#86868b] hover:text-white hover:bg-white/5 transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 overflow-y-auto">
          {/* Reaktion der Bevölkerung */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-mono font-semibold text-[#86868b]">
              Reaktion der Bevölkerung
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PopulationReactionCard
                title="Jugend & Erwerbstätige"
                icon={<Zap className="w-4 h-4 text-amber-400 shrink-0" />}
                value={nextMetrics.youthSatisfaction}
                prevValue={prevMetrics.youthSatisfaction}
                reaction={youthReaction}
              />
              <PopulationReactionCard
                title="Senioren & Rentner"
                icon={<Heart className="w-4 h-4 text-rose-400 shrink-0" />}
                value={nextMetrics.retireeSatisfaction}
                prevValue={prevMetrics.retireeSatisfaction}
                reaction={retireeReaction}
              />
            </div>
          </div>

          {/* Kennzahlen & Veränderungen */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-mono font-semibold text-[#86868b]">
              Veränderung der Kennzahlen
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <MetricDeltaCard
                label="Beitragssatz"
                prevText={formatValue(prevMacro.contributionRate, 2, '%')}
                nextText={formatValue(nextMacro.contributionRate, 2, '%')}
                deltaText={formatSigned(rateDelta, 2, 'Pp.')}
                tone={rateDelta <= -0.01 ? 'good' : rateDelta >= 0.01 ? 'bad' : 'neutral'}
              />
              <MetricDeltaCard
                label="Rentenniveau"
                prevText={formatValue(prevMacro.pensionLevel, 1, '%')}
                nextText={formatValue(nextMacro.pensionLevel, 1, '%')}
                deltaText={formatSigned(levelDelta, 1, 'Pp.')}
                tone={levelDelta >= 0.1 ? 'good' : levelDelta <= -0.1 ? 'bad' : 'neutral'}
              />
              <MetricDeltaCard
                label="Generationenkapital"
                prevText={formatValue(prevMacro.generationCapitalFund, 1, 'Mrd. €')}
                nextText={formatValue(nextMacro.generationCapitalFund, 1, 'Mrd. €')}
                deltaText={formatSigned(fundDelta, 1, 'Mrd. €')}
                tone={fundDelta >= 0.1 ? 'good' : fundDelta <= -0.1 ? 'bad' : 'neutral'}
              />
              <MetricDeltaCard
                label="Rentenrücklage"
                prevText={formatValue(prevMetrics.reserveMonths, 2, 'Mon.')}
                nextText={formatValue(nextMetrics.reserveMonths, 2, 'Mon.')}
                deltaText={formatSigned(reserveDelta, 2, 'Mon.')}
                tone={reserveDelta >= 0.01 ? 'good' : reserveDelta <= -0.01 ? 'bad' : 'neutral'}
              />
              <MetricDeltaCard
                label="Politisches Kapital"
                prevText={`${formatNumber(prevMetrics.politicalCapital, 0)} / 100`}
                nextText={`${formatNumber(nextMetrics.politicalCapital, 0)} / 100`}
                deltaText={formatSigned(capitalDelta, 0)}
                tone={capitalDelta > 0 ? 'good' : capitalDelta < 0 ? 'bad' : 'neutral'}
              />
              <MetricDeltaCard
                label="Score"
                prevText={formatNumber(prevMetrics.score, 0)}
                nextText={formatNumber(nextMetrics.score, 0)}
                deltaText={formatSigned(summary.scoreDelta, 0, 'Pkt.')}
                tone={summary.scoreDelta > 0 ? 'good' : 'neutral'}
              />
            </div>
          </div>

          {feedback.marketNote && (
            <div className="p-3.5 rounded-xl bg-amber-400/[0.06] border border-amber-400/25 text-xs text-amber-200 leading-relaxed">
              <strong className="text-amber-300">Kapitalmarkt: </strong>
              {feedback.marketNote}
            </div>
          )}

          <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
            <h3 className="text-[11px] font-mono font-semibold text-[#f5f5f7]">
              Auswirkungen im Überblick
            </h3>
            <div className="space-y-1.5 text-xs text-[#a1a1a6] leading-relaxed">
              {impactNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-white/10 bg-black/25">
          <label className="inline-flex items-center gap-2 text-xs text-[#86868b] hover:text-[#f5f5f7] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={!showFuturePopups}
              onChange={(e) => onSetShowFuturePopups(!e.target.checked)}
              className="w-3.5 h-3.5 rounded border-white/20 bg-black accent-amber-400 cursor-pointer"
            />
            <span>Dieses Popup künftig nicht mehr anzeigen</span>
          </label>

          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-black hover:bg-amber-300 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>Weiter zu Jahr {summary.toYear}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
