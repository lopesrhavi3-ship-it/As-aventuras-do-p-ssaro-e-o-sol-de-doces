import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Coins, Lock, Search, Shirt, X } from 'lucide-react';
import { BIRD_SKINS, OUTFIT_ITEMS, SaveData } from '../game/types';
import { BirdPreview } from './BirdPreview';

interface WardrobeModalProps {
  save: SaveData;
  onSelectBird: (id: string) => void;
  onBuyBird: (id: string, cost: number) => void;
  onSelectOutfit: (id: string) => void;
  onBuyOutfit: (id: string, cost: number) => void;
  onClose: () => void;
}

const ITEMS_PER_PAGE = 12;

type BirdFilter = 'all' | 'unlocked' | 'scales' | 'rainbow';
type OutfitFilter = 'all' | 'unlocked' | 'head' | 'back' | 'neck' | 'eyes' | 'full';

const BIRD_FILTERS: Array<{ id: BirdFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'unlocked', label: 'Liberados' },
  { id: 'scales', label: 'Escamas' },
  { id: 'rainbow', label: 'Arco-Íris' },
];

const OUTFIT_FILTERS: Array<{ id: OutfitFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'unlocked', label: 'Liberadas' },
  { id: 'head', label: 'Cabeça' },
  { id: 'back', label: 'Costas' },
  { id: 'neck', label: 'Pescoço' },
  { id: 'eyes', label: 'Olhos' },
  { id: 'full', label: 'Espacial' },
];

export function WardrobeModal({
  save,
  onSelectBird,
  onBuyBird,
  onSelectOutfit,
  onBuyOutfit,
  onClose,
}: WardrobeModalProps) {
  const [tab, setTab] = useState<'birds' | 'outfits'>('birds');
  const [search, setSearch] = useState('');
  const [birdFilter, setBirdFilter] = useState<BirdFilter>('all');
  const [outfitFilter, setOutfitFilter] = useState<OutfitFilter>('all');
  const [page, setPage] = useState(1);

  const equippedBird = BIRD_SKINS.find((b) => b.id === save.equippedBird) || BIRD_SKINS[0];
  const equippedOutfit = OUTFIT_ITEMS.find((o) => o.id === save.equippedOutfit) || OUTFIT_ITEMS[0];

  const normalizedQuery = search.trim().toLowerCase();

  const filteredBirds = useMemo(() => {
    return BIRD_SKINS.filter((bird) => {
      if (birdFilter === 'unlocked' && !save.unlockedBirds.includes(bird.id)) return false;
      if (birdFilter === 'scales' && bird.pattern !== 'scales' && bird.id !== 'sky') return false;
      if (birdFilter === 'rainbow' && !bird.rainbow) return false;
      if (normalizedQuery && !bird.name.toLowerCase().includes(normalizedQuery)) return false;
      return true;
    });
  }, [birdFilter, normalizedQuery, save.unlockedBirds]);

  const filteredOutfits = useMemo(() => {
    return OUTFIT_ITEMS.filter((item) => {
      if (outfitFilter === 'unlocked' && !save.unlockedOutfits.includes(item.id)) return false;
      if (
        (outfitFilter === 'head' ||
          outfitFilter === 'back' ||
          outfitFilter === 'neck' ||
          outfitFilter === 'eyes' ||
          outfitFilter === 'full') &&
        item.slot !== outfitFilter
      ) {
        return false;
      }
      if (normalizedQuery && !item.name.toLowerCase().includes(normalizedQuery)) return false;
      return true;
    });
  }, [outfitFilter, normalizedQuery, save.unlockedOutfits]);

  const activeTotal = tab === 'birds' ? filteredBirds.length : filteredOutfits.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;

  const visibleBirds = tab === 'birds' ? filteredBirds.slice(startIdx, startIdx + ITEMS_PER_PAGE) : [];
  const visibleOutfits =
    tab === 'outfits' ? filteredOutfits.slice(startIdx, startIdx + ITEMS_PER_PAGE) : [];

  const handleTabChange = (nextTab: 'birds' | 'outfits') => {
    setTab(nextTab);
    setSearch('');
    setPage(1);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2.5">
      <div className="animate-pop-in flex max-h-[94dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border border-white/25 bg-[#0f1d3a] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Shirt className="h-5 w-5 shrink-0 text-amber-300" />
            <h2 className="font-display text-lg font-bold truncate">
              Roupas e Pássaros
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-xl bg-slate-900/80 px-2.5 py-1 font-display text-xs font-bold text-yellow-300 tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              <span>{save.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar guarda-roupa"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Compact Live Preview + Tabs */}
        <div className="flex flex-col gap-2.5 border-b border-white/10 bg-gradient-to-b from-sky-500/20 via-indigo-500/10 to-transparent px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-sky-400/20">
              <BirdPreview
                skinId={save.equippedBird}
                outfitId={save.equippedOutfit}
                size={74}
                scale={1.08}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-base font-bold text-white truncate">
                {equippedBird.name}
              </div>
              <div className="text-xs text-sky-200 truncate">
                Roupa: {equippedOutfit.name}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-300">
                {BIRD_SKINS.length} pássaros e {OUTFIT_ITEMS.length} roupas!
              </div>
            </div>
          </div>

          {/* Tabs with Live Catalog Counts */}
          <div className="flex w-full gap-1 rounded-xl bg-slate-900/75 p-1">
            <button
              type="button"
              onClick={() => handleTabChange('birds')}
              className={`flex-1 rounded-lg px-3 py-1.5 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'birds'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              Pássaros ({BIRD_SKINS.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('outfits')}
              className={`flex-1 rounded-lg px-3 py-1.5 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'outfits'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              Roupas ({OUTFIT_ITEMS.length})
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={tab === 'birds' ? 'Buscar pássaro...' : 'Buscar roupa...'}
              className="w-full rounded-xl border border-white/15 bg-slate-900/75 py-1.5 pl-8 pr-8 text-xs text-white placeholder-slate-400 outline-none focus:border-amber-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {tab === 'birds'
              ? BIRD_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setBirdFilter(f.id);
                      setPage(1);
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      birdFilter === f.id
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {f.label}
                  </button>
                ))
              : OUTFIT_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setOutfitFilter(f.id);
                      setPage(1);
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      outfitFilter === f.id
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
          </div>
        </div>

        {/* Scrollable 2-column Grid (max 12 live canvases per page) */}
        <div className="custom-scroll flex-1 overflow-y-auto p-3">
          {activeTotal === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-slate-300">
              <span>Nenhum item encontrado.</span>
            </div>
          ) : tab === 'birds' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {visibleBirds.map((bird) => {
                const unlocked = save.unlockedBirds.includes(bird.id);
                const equipped = save.equippedBird === bird.id;
                const canAfford = save.coins >= bird.cost;
                return (
                  <div
                    key={bird.id}
                    className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition-colors ${
                      equipped
                        ? 'border-amber-300 bg-amber-400/15'
                        : 'border-white/12 bg-slate-900/55 hover:bg-slate-900/80'
                    }`}
                  >
                    <BirdPreview
                      skinId={bird.id}
                      outfitId={save.equippedOutfit}
                      size={70}
                      scale={0.98}
                    />
                    <div className="mt-1 font-display text-xs font-bold leading-tight line-clamp-1">
                      {bird.name}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-300 line-clamp-2 min-h-[26px]">
                      {bird.description}
                    </p>
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => {
                        if (unlocked) onSelectBird(bird.id);
                        else onBuyBird(bird.id, bird.cost);
                      }}
                      className={`mt-2 flex w-full items-center justify-center gap-1 rounded-xl px-2 py-1.5 font-display text-[11px] font-bold transition-transform active:scale-95 ${
                        equipped
                          ? 'bg-emerald-400 text-slate-950'
                          : unlocked
                            ? 'bg-white/15 text-white hover:bg-white/25'
                            : canAfford
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              : 'cursor-not-allowed bg-slate-800 text-slate-400'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Em uso</span>
                        </>
                      ) : unlocked ? (
                        <span>Usar</span>
                      ) : (
                        <>
                          {canAfford ? <Coins className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                          <span className="tabular-nums">{bird.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {visibleOutfits.map((item) => {
                const unlocked = save.unlockedOutfits.includes(item.id);
                const equipped = save.equippedOutfit === item.id;
                const canAfford = save.coins >= item.cost;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition-colors ${
                      equipped
                        ? 'border-amber-300 bg-amber-400/15'
                        : 'border-white/12 bg-slate-900/55 hover:bg-slate-900/80'
                    }`}
                  >
                    <BirdPreview
                      skinId={save.equippedBird}
                      outfitId={item.id}
                      size={70}
                      scale={0.98}
                    />
                    <div className="mt-1 font-display text-xs font-bold leading-tight line-clamp-1">
                      {item.name}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-300 line-clamp-2 min-h-[26px]">
                      {item.description}
                    </p>
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => {
                        if (unlocked) onSelectOutfit(item.id);
                        else onBuyOutfit(item.id, item.cost);
                      }}
                      className={`mt-2 flex w-full items-center justify-center gap-1 rounded-xl px-2 py-1.5 font-display text-[11px] font-bold transition-transform active:scale-95 ${
                        equipped
                          ? 'bg-emerald-400 text-slate-950'
                          : unlocked
                            ? 'bg-white/15 text-white hover:bg-white/25'
                            : canAfford
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              : 'cursor-not-allowed bg-slate-800 text-slate-400'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Em uso</span>
                        </>
                      ) : unlocked ? (
                        <span>Vestir</span>
                      ) : (
                        <>
                          {canAfford ? <Coins className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                          <span className="tabular-nums">{item.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-slate-900/70 px-3 py-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 font-display text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Anterior</span>
          </button>

          <div className="text-center font-display text-[11px] font-bold text-slate-200 tabular-nums">
            Página {safePage} de {totalPages}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 font-display text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Próxima</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
