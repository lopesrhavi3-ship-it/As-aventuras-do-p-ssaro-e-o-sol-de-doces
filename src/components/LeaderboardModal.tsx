import { useEffect, useState } from 'react';
import { Crown, Medal, RefreshCw, Send, Trophy, Users, X } from 'lucide-react';
import {
  fetchLeaderboard,
  getSavedPlayerName,
  LEADERBOARD_SIZE,
  LeaderboardEntry,
  loadLocalLeaderboard,
  submitLeaderboardScore,
} from '../game/leaderboard';
import { SaveData } from '../game/types';
import { BirdPreview } from './BirdPreview';

interface LeaderboardModalProps {
  save: SaveData;
  onClose: () => void;
}

const RANK_LABELS = ['1º', '2º', '3º', '4º', '5º', '6º', '7º'];

function getRankStyle(rank: number): {
  card: string;
  badge: string;
  scoreColor: string;
} {
  if (rank === 1) {
    return {
      card: 'border-amber-300/80 bg-gradient-to-r from-amber-500/25 via-yellow-400/15 to-slate-900/85 shadow-[0_0_20px_rgba(250,204,21,0.22)]',
      badge: 'bg-amber-400 text-slate-950 border-amber-200',
      scoreColor: 'text-amber-300',
    };
  }
  if (rank === 2) {
    return {
      card: 'border-slate-200/70 bg-gradient-to-r from-slate-300/20 via-slate-200/10 to-slate-900/85',
      badge: 'bg-slate-200 text-slate-950 border-white',
      scoreColor: 'text-slate-100',
    };
  }
  if (rank === 3) {
    return {
      card: 'border-orange-300/70 bg-gradient-to-r from-orange-500/22 via-amber-700/12 to-slate-900/85',
      badge: 'bg-orange-400 text-slate-950 border-orange-200',
      scoreColor: 'text-orange-200',
    };
  }
  return {
    card: 'border-white/15 bg-slate-900/72',
    badge: 'bg-sky-500/25 text-sky-200 border-sky-300/35',
    scoreColor: 'text-sky-200',
  };
}

export function LeaderboardModal({ save, onClose }: LeaderboardModalProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>(() => loadLocalLeaderboard());
  const [loading, setLoading] = useState<boolean>(true);
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName());
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const loadEntries = async () => {
    setLoading(true);
    const data = await fetchLeaderboard();
    setEntries(data);
    setLoading(false);
  };

  useEffect(() => {
    void loadEntries();
  }, []);

  const handleSubmitPersonalBest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (save.highScore <= 0) return;
    const trimmed = playerName.trim();
    if (!trimmed) {
      setStatusMsg({ text: 'Digite seu nome primeiro.', ok: false });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await submitLeaderboardScore({
        name: trimmed,
        score: save.highScore,
        level: save.highestLevel,
        skinId: save.equippedBird,
        outfitId: save.equippedOutfit,
        mode: 'solo',
      });
      setEntries(res.entries);
      if (res.rank) {
        setStatusMsg({
          text: res.savedOffline
            ? `Você ficou em ${res.rank}º lugar (salvo neste aparelho)!`
            : `Recorde salvo em ${res.rank}º lugar!`,
          ok: true,
        });
      } else {
        setStatusMsg({
          text: 'Recorde enviado! Suba mais pontos para entrar no Top 7.',
          ok: true,
        });
      }
    } catch (err) {
      setStatusMsg({
        text: err instanceof Error ? err.message : 'Erro ao salvar recorde.',
        ok: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const slots = Array.from({ length: LEADERBOARD_SIZE }, (_, idx) => ({
    rank: idx + 1,
    entry: entries[idx] ?? null,
  }));

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3">
      <div className="animate-pop-in flex max-h-[92dvh] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border-2 border-amber-300/45 bg-[#0b1933] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 bg-gradient-to-r from-amber-500/20 via-sky-500/10 to-indigo-500/20 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-300/50 bg-amber-400/20 text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight text-white">
                Ranking Top 7
              </h2>
              <p className="text-[11px] font-semibold text-sky-200/90">
                Recordes do 1º ao 7º lugar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void loadEntries()}
              disabled={loading}
              aria-label="Atualizar ranking"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-sky-200 transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ranking"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable 1º–7º Podium List */}
        <div className="flex-1 space-y-2 overflow-y-auto px-3.5 py-3">
          {slots.map(({ rank, entry }) => {
            const st = getRankStyle(rank);
            return (
              <div
                key={rank}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 transition-colors ${st.card}`}
              >
                {/* Rank Badge */}
                <div
                  className={`flex h-9 w-11 shrink-0 items-center justify-center gap-0.5 rounded-xl border font-display text-sm font-bold ${st.badge}`}
                >
                  {rank === 1 && <Crown className="h-3.5 w-3.5 shrink-0" />}
                  {(rank === 2 || rank === 3) && <Medal className="h-3.5 w-3.5 shrink-0" />}
                  <span>{RANK_LABELS[rank - 1]}</span>
                </div>

                {entry ? (
                  <>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-950/50">
                      <BirdPreview
                        skinId={entry.skinId}
                        outfitId={entry.outfitId}
                        size={42}
                        scale={0.62}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-display text-sm font-bold text-white">
                          {entry.name}
                        </span>
                        {entry.mode === 'duo' && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-500/25 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">
                            <Users className="h-2.5 w-2.5" />
                            Dupla
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-sky-200/85 tabular-nums">
                        Nível {entry.level}
                      </div>
                    </div>
                    <div className="shrink-0 text-right leading-none">
                      <div className={`font-display text-base font-bold tabular-nums ${st.scoreColor}`}>
                        {entry.score.toLocaleString('pt-BR')}
                      </div>
                      <div className="mt-0.5 text-[10px] font-semibold text-white/60">
                        pts
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-between py-1">
                    <span className="text-xs font-semibold text-slate-400">
                      Vaga aberta — faça um recorde!
                    </span>
                    <span className="font-display text-sm font-bold text-slate-500">—</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Submit Personal High Score Footer */}
        <div className="border-t border-white/15 bg-slate-950/55 px-3.5 py-3">
          {save.highScore > 0 ? (
            <form onSubmit={(e) => void handleSubmitPersonalBest(e)} className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-sky-200">
                <span>Seu melhor recorde:</span>
                <span className="font-display text-sm text-amber-300 tabular-nums">
                  {save.highScore.toLocaleString('pt-BR')} pts · Nível {save.highestLevel}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Digite seu nome..."
                  className="min-w-0 flex-1 rounded-xl border border-white/25 bg-slate-900/90 px-3 py-2 text-sm font-semibold text-white placeholder-slate-400 outline-none focus:border-amber-300"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 font-display text-sm font-bold text-slate-950 transition-transform active:scale-95 hover:bg-amber-300 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Enviando...' : 'Registrar'}</span>
                </button>
              </div>
              {statusMsg && (
                <p
                  className={`text-center text-xs font-bold ${
                    statusMsg.ok ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {statusMsg.text}
                </p>
              )}
            </form>
          ) : (
            <p className="text-center text-xs font-semibold text-sky-200/90">
              Jogue uma partida para registrar seu nome no Ranking Top 7!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
