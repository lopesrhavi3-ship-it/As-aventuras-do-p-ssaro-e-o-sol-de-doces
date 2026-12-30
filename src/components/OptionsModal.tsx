import { Gauge, Music, SlidersHorizontal, Sparkles, Sun, Volume2, X } from 'lucide-react';
import { FpsLimit, GameSettings, GraphicsQuality } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface OptionsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

const GRAPHICS_OPTIONS: Array<{ value: GraphicsQuality; label: string }> = [
  { value: 'low', label: 'Baixo' },
  { value: 'medium', label: 'Médio' },
  { value: 'high', label: 'Alto' },
];

const FPS_OPTIONS: Array<{ value: FpsLimit; label: string }> = [
  { value: 30, label: '30 FPS' },
  { value: 60, label: '60 FPS' },
  { value: 0, label: 'Ilimitado' },
];

export function OptionsModal({ settings, onChange, onClose }: OptionsModalProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-3">
      <div className="animate-pop-in w-full max-w-md overflow-hidden rounded-3xl border border-white/25 bg-[#0f1d3a] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-xl font-bold">Opções</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar opções"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Settings List */}
        <div className="space-y-5 p-5">
          {/* Gráfico */}
          <div>
            <div className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-slate-100">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Gráfico</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-900/75 p-1">
              {GRAPHICS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...settings, graphics: opt.value })}
                  className={`rounded-lg px-3 py-2 font-display text-sm font-bold transition-colors whitespace-nowrap ${
                    settings.graphics === opt.value
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Luz do jogo */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-100">
                <Sun className="h-4 w-4 text-yellow-300" />
                <span>Luz do jogo</span>
              </div>
              <span className="font-display text-sm font-bold text-yellow-200 tabular-nums">
                {Math.round(settings.brightness * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={65}
              max={125}
              step={5}
              value={Math.round(settings.brightness * 100)}
              onChange={(e) =>
                onChange({ ...settings, brightness: Number(e.target.value) / 100 })
              }
              className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-amber-400"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>Escuro</span>
              <span>Normal</span>
              <span>Brilhante</span>
            </div>
          </div>

          {/* FPS */}
          <div>
            <div className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-slate-100">
              <Gauge className="h-4 w-4 text-emerald-300" />
              <span>FPS</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-900/75 p-1">
              {FPS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...settings, fpsLimit: opt.value })}
                  className={`rounded-lg px-2 py-2 font-display text-sm font-bold transition-colors whitespace-nowrap ${
                    settings.fpsLimit === opt.value
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <label className="mt-2.5 flex cursor-pointer items-center justify-between text-sm text-slate-200">
              <span>Mostrar contador de FPS</span>
              <input
                type="checkbox"
                checked={settings.showFps}
                onChange={(e) => onChange({ ...settings, showFps: e.target.checked })}
                className="h-5 w-5 accent-emerald-400"
              />
            </label>
          </div>

          {/* Audio Toggles */}
          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => onChange({ ...settings, musicEnabled: !settings.musicEnabled })}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-left transition-colors hover:bg-slate-900/85"
            >
              <div className="flex items-center gap-3">
                <Music className="h-5 w-5 text-pink-300" />
                <span className="font-display text-sm font-bold">Música</span>
              </div>
              <span
                className={`rounded-lg px-3 py-1 font-display text-xs font-bold ${
                  settings.musicEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-700 text-slate-200'
                }`}
              >
                {settings.musicEnabled ? 'Ligada' : 'Desligada'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChange({ ...settings, sfxEnabled: !settings.sfxEnabled })}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-left transition-colors hover:bg-slate-900/85"
            >
              <div className="flex items-center gap-3">
                <Volume2 className="h-5 w-5 text-sky-300" />
                <span className="font-display text-sm font-bold">Sons do jogo</span>
              </div>
              <span
                className={`rounded-lg px-3 py-1 font-display text-xs font-bold ${
                  settings.sfxEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-700 text-slate-200'
                }`}
              >
                {settings.sfxEnabled ? 'Ligados' : 'Desligados'}
              </span>
            </button>
          </div>
        </div>

        {/* Footer Action */}
        <div className="space-y-2 border-t border-white/10 px-5 py-3.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-amber-400 py-3 font-display text-base font-bold text-slate-950 transition-transform active:scale-98 hover:bg-amber-300"
          >
            Pronto
          </button>
        </div>
      </div>
    </div>
  );
}
