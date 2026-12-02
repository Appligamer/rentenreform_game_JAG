import React, { useEffect, useRef, useState } from 'react';
import { DESIGNER_ASSET_SPECS } from '../data/designerSpecsData';
import { HandDrawnFrame } from './HandDrawnFrame';
import { Copy, Check, FileText } from 'lucide-react';

export const DesignerAssetExplorer: React.FC = () => {
  const [filter, setFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const filteredAssets =
    filter === 'all'
      ? DESIGNER_ASSET_SPECS
      : DESIGNER_ASSET_SPECS.filter((a) => a.category === filter);

  const copyToClipboard = async (text: string, id: string) => {
    setCopyError(null);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch {
      ok = false;
    }

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }

    if (ok) {
      setCopiedId(id);
      resetTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
    } else {
      setCopiedId(null);
      setCopyError('Zwischenablage in dieser Umgebung blockiert.');
      resetTimerRef.current = window.setTimeout(() => setCopyError(null), 3000);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#86868b] mb-1 font-mono">
            <span>Art Direction &amp; Asset-Pipeline</span>
            <span aria-hidden="true" className="h-3 w-px bg-white/15" />
            <span>Ordner: artworks/</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white text-balance">
            Asset-Katalog für Grafik &amp; Illustration
          </h1>
          <p className="text-sm text-[#86868b] max-w-2xl mt-1 leading-relaxed">
            Lege fertige Grafiken mit dem exakten Dateinamen in{' '}
            <code className="text-amber-400 font-mono">artworks/</code> ab. Fehlt eine Datei, nutzt
            das Spiel die eingebauten Vektor-Illustrationen.
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(
                'Siehe artworks/README.md und graphic_designer_briefing.md im Projekt-Hauptordner.',
                'full_doc'
              )
            }
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/15 text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {copiedId === 'full_doc' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <FileText className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{copiedId === 'full_doc' ? 'Kopiert!' : 'Briefing-Pfad kopieren'}</span>
          </button>
          {copyError && (
            <span role="status" className="text-[11px] text-rose-400">
              {copyError}
            </span>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label="Assets filtern"
        className="flex items-center gap-1 p-1 bg-[#161617] rounded-xl border border-white/10 w-fit overflow-x-auto"
      >
        {[
          { id: 'all', label: 'Alle Komponenten' },
          { id: 'background', label: 'Hintergründe' },
          { id: 'character', label: 'Charaktere' },
          { id: 'card', label: 'Entscheidungskarten' },
          { id: 'badge', label: 'Metrik-Badges' },
          { id: 'award', label: 'Urkunden & Trophäen' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              filter === tab.id
                ? 'bg-white text-black font-semibold shadow-sm'
                : 'text-[#86868b] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredAssets.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#161617] border border-white/10 text-center text-xs text-[#86868b]">
          Keine Asset-Spezifikationen in dieser Kategorie gefunden.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAssets.map((asset) => (
            <div
              key={asset.id}
              className="p-5 rounded-2xl bg-[#161617] border border-white/10 flex flex-col justify-between"
            >
              <div>
                <HandDrawnFrame
                  assetPath={asset.filePath}
                  title={asset.title}
                  designerInstruction={asset.instruction}
                  dimensions={asset.dimensions}
                  heightClass="h-44 mb-4"
                  variant="blueprint"
                />

                <div className="flex items-center justify-between gap-2 mb-1">
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    {asset.title}
                  </h3>
                  <span className="font-mono text-[10px] text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded tabular-nums">
                    {asset.dimensions}
                  </span>
                </div>

                <div className="text-[11px] text-[#86868b] font-mono mb-3">
                  Ablageort (optional): <span className="text-amber-300">{asset.filePath}</span>
                </div>

                <div className="space-y-2 text-xs mb-4">
                  <div>
                    <span className="text-[#86868b]">Format &amp; Alpha: </span>
                    <span className="text-white font-medium">{asset.format}</span>
                  </div>
                  <div>
                    <span className="text-[#86868b]">Stimmung: </span>
                    <span className="text-white font-medium">{asset.mood}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 text-[11px] text-[#86868b] leading-relaxed">
                    <span className="text-white font-semibold block mb-0.5">
                      Zeichen-Anweisung:
                    </span>
                    {asset.instruction}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  void copyToClipboard(
                    `Asset: ${asset.title}\nDateipfad: ${asset.filePath}\nMaße: ${asset.dimensions}\nFormat: ${asset.format}\nAnweisung: ${asset.instruction}`,
                    asset.id
                  )
                }
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {copiedId === asset.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Spezifikation kopiert!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-white/60" />
                    <span>Spezifikation kopieren</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
