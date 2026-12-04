import React, { useState } from 'react';
import { MacroState, CitizenProfile } from '../types';
import { PensionMathEngine } from '../simulation/pensionEngine';
import { HandDrawnFrame } from './HandDrawnFrame';
import { hapticEngine } from '../utils/haptics';
import { Wallet, PiggyBank, ShieldCheck } from 'lucide-react';

interface CitizenSimulationProps {
  macro: MacroState;
}

export const CitizenSimulation: React.FC<CitizenSimulationProps> = ({ macro }) => {
  const [profile, setProfile] = useState<CitizenProfile>({
    name: 'Felix / Mia',
    age: 22,
    grossIncome: 42000,
    accumulatedPoints: 1.0,
    monthlyEtfSavings: 150,
    etfPortfolioValue: 4200,
    bavMonthlySavings: 80,
  });

  const [careerYears, setCareerYears] = useState(43);

  const projectedPoints =
    macro.averageGrossSalary > 0
      ? Number((careerYears * (profile.grossIncome / macro.averageGrossSalary)).toFixed(2))
      : 0;

  // Zinseszinsrechnung für ETF-Sparplan (6 % Realrendite nach Inflation)
  const monthlyRate = 0.06 / 12.0;
  const totalMonths = careerYears * 12;
  const futureEtfPortfolio = Math.round(
    profile.etfPortfolioValue * Math.pow(1 + monthlyRate, totalMonths) +
      profile.monthlyEtfSavings *
        ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate)
  );

  const futureProfile: CitizenProfile = {
    ...profile,
    accumulatedPoints: projectedPoints,
    etfPortfolioValue: futureEtfPortfolio,
  };

  const results = PensionMathEngine.calculateCitizen(futureProfile, macro);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#86868b] mb-1 font-mono">
            <span>Persönlicher Vorsorge-Simulator</span>
            <span aria-hidden="true" className="h-3 w-px bg-white/15" />
            <span>Gen Z &amp; Generation Alpha</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white text-balance">
            Mein Lebenslauf &amp; Das 3-Säulen-Modell
          </h1>
          <p className="text-sm text-[#86868b] max-w-2xl mt-1 leading-relaxed">
            Berechne deine persönliche Rentenlücke unter den aktuellen Rahmenbedingungen und schließe sie über das 3-Säulen-Modell.
          </p>
        </div>

        <div className="w-24 h-24 shrink-0">
          <HandDrawnFrame
            assetPath="artworks/characters/char_worker_young_neutral.png"
            title="Berufseinsteiger"
            designerInstruction="Gen Z/Alpha, 22 J., optimistisch mit Laptop & Rucksack."
            dimensions="512 x 512 px"
            heightClass="h-24 w-24"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl apple-glass-card flex flex-col justify-between">
          <div className="text-xs text-[#86868b] mb-2 flex items-center justify-between">
            <span>1. Säule: Gesetzlich (GRV)</span>
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white tabular-nums">
            {results.statutoryPensionMonthly.toLocaleString('de-DE')} €
          </div>
          <p className="text-[11px] text-[#86868b] mt-2 tabular-nums">
            {projectedPoints} Entgeltpunkte bei {macro.currentPensionValue.toFixed(2)} € Rentenwert.
          </p>
        </div>

        <div className="p-5 rounded-2xl apple-glass-card flex flex-col justify-between">
          <div className="text-xs text-[#86868b] mb-2 flex items-center justify-between">
            <span>2. Säule: Betrieblich (bAV)</span>
            <Wallet className="w-3.5 h-3.5 text-white/60" />
          </div>
          <div className="text-2xl font-bold font-mono text-white tabular-nums">
            {results.bavPensionMonthly.toLocaleString('de-DE')} €
          </div>
          <p className="text-[11px] text-[#86868b] mt-2 tabular-nums">
            {profile.bavMonthlySavings} € monatliche Entgeltumwandlung inkl. Arbeitgeberzuschuss.
          </p>
        </div>

        <div className="p-5 rounded-2xl apple-glass-card flex flex-col justify-between">
          <div className="text-xs text-[#86868b] mb-2 flex items-center justify-between">
            <span>3. Säule: Eigener ETF-Sparplan</span>
            <PiggyBank className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
            {results.privatePensionMonthly.toLocaleString('de-DE')} €
          </div>
          <p className="text-[11px] text-[#86868b] mt-2 tabular-nums">
            Entnahme aus ca. {futureEtfPortfolio.toLocaleString('de-DE')} € Depotvermögen (4 %-Regel).
          </p>
        </div>

        <div
          className={`p-5 rounded-2xl border flex flex-col justify-between ${
            results.pensionGapMonthly <= 0
              ? 'bg-emerald-950/20 border-emerald-500/30'
              : 'bg-red-950/20 border-red-500/30'
          }`}
        >
          <div className="text-xs text-[#86868b] mb-2 flex items-center justify-between">
            <span>Gesamtrente vs. Ziel</span>
            <span
              className={`font-semibold text-xs ${
                results.pensionGapMonthly <= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {results.pensionGapMonthly <= 0 ? 'Gedeckt' : 'Rentenlücke'}
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tabular-nums">
            {results.totalPensionMonthly.toLocaleString('de-DE')} €
          </div>
          <p className="text-[11px] text-[#86868b] mt-2 tabular-nums">
            Ziel (75 % Netto): {results.targetPensionMonthly.toLocaleString('de-DE')} € |{' '}
            <span className={results.pensionGapMonthly <= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
              {results.pensionGapMonthly <= 0
                ? `+${Math.abs(results.pensionGapMonthly)} € Überschuss`
                : `-${results.pensionGapMonthly} € Lücke`}
            </span>
          </p>
        </div>
      </div>

      <div className="p-6 rounded-2xl apple-glass">
        <h2 className="text-base font-bold text-white mb-6">
          Eigene Karriere- &amp; Sparparameter anpassen
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex justify-between items-center text-xs mb-2">
              <label htmlFor="citizen-gross-income" className="text-white font-medium">
                Jahresbruttogehalt
              </label>
              <span className="font-mono text-white font-bold tabular-nums">
                {profile.grossIncome.toLocaleString('de-DE')} €
              </span>
            </div>
            <input
              id="citizen-gross-income"
              type="range"
              min="24000"
              max="120000"
              step="2000"
              value={profile.grossIncome}
              onChange={(e) => {
                hapticEngine.triggerThrottled('selection', 80);
                setProfile({ ...profile, grossIncome: Number(e.target.value) });
              }}
              className="w-full accent-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            />
            <p className="text-[11px] text-[#86868b] mt-1 tabular-nums">
              Durchschnittsentgelt 2026: {macro.averageGrossSalary.toLocaleString('de-DE')} €
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center text-xs mb-2">
              <label htmlFor="citizen-etf-savings" className="text-white font-medium">
                Monatliche ETF-Sparrate
              </label>
              <span className="font-mono text-amber-400 font-bold tabular-nums">
                {profile.monthlyEtfSavings} € / Monat
              </span>
            </div>
            <input
              id="citizen-etf-savings"
              type="range"
              min="0"
              max="1000"
              step="25"
              value={profile.monthlyEtfSavings}
              onChange={(e) => {
                hapticEngine.triggerThrottled('selection', 80);
                setProfile({
                  ...profile,
                  monthlyEtfSavings: Number(e.target.value),
                });
              }}
              className="w-full accent-amber-400 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            />
            <p className="text-[11px] text-[#86868b] mt-1">
              Kalkuliert mit 6 % Realrendite nach Inflation und Kosten.
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center text-xs mb-2">
              <label htmlFor="citizen-career-years" className="text-white font-medium">
                Geplante Beitragsjahre
              </label>
              <span className="font-mono text-white font-bold tabular-nums">
                {careerYears} Jahre (Alter {profile.age + careerYears})
              </span>
            </div>
            <input
              id="citizen-career-years"
              type="range"
              min="30"
              max="50"
              step="1"
              value={careerYears}
              onChange={(e) => {
                hapticEngine.triggerThrottled('selection', 80);
                setCareerYears(Number(e.target.value));
              }}
              className="w-full accent-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            />
            <p className="text-[11px] text-[#86868b] mt-1">
              Mehr Beitragsjahre erhöhen Entgeltpunkte und Zinseszins im Depot.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
