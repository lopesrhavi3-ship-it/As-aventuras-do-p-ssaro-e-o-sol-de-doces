import zupixLogo from '../assets/images/zupix_games_logo_1798483743154.jpg';

export function ZupixBadge() {
  return (
    <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-emerald-400/80 bg-slate-950/85 p-1.5 pr-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
      <img
        src={zupixLogo}
        alt="Zupix Games"
        className="h-10 w-10 rounded-xl border border-emerald-400/80 object-cover"
      />
      <div className="rounded-lg border-2 border-emerald-400 bg-black px-2.5 py-1 leading-none shadow-inner">
        <span className="font-display text-sm font-bold tracking-wide text-emerald-400 sm:text-base">
          Zupix Games
        </span>
      </div>
    </div>
  );
}
