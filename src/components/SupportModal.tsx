import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Heart,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getSafeExternalUrl, SUPPORT_CONFIG } from '../config/support';
import { buildPixBrCode } from '../game/pix';

interface SupportModalProps {
  onClose: () => void;
}

export function SupportModal({ onClose }: SupportModalProps) {
  const [tab, setTab] = useState<'pix' | 'card'>('pix');
  const [selectedAmount, setSelectedAmount] = useState<number>(5);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [copiedMode, setCopiedMode] = useState<'key' | 'code' | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeUrl = getSafeExternalUrl(SUPPORT_CONFIG.supportUrl);
  const hasPix = SUPPORT_CONFIG.pixKey.trim().length > 0;

  const effectiveAmount = useMemo(() => {
    const parsed = Number(customAmount.replace(',', '.'));
    if (customAmount.trim() !== '' && Number.isFinite(parsed) && parsed >= 1) {
      return Math.min(10000, Math.round(parsed * 100) / 100);
    }
    return selectedAmount;
  }, [customAmount, selectedAmount]);

  const pixBrCode = useMemo(() => {
    if (!hasPix) return '';
    return buildPixBrCode({
      key: SUPPORT_CONFIG.pixKey,
      keyType: SUPPORT_CONFIG.pixKeyType,
      merchantName: SUPPORT_CONFIG.creatorName,
      merchantCity: 'BRASIL',
      amount: effectiveAmount,
      description: 'Valeu Demais Ceu dos Doces',
      txid: 'CEUDOSDOCES',
    });
  }, [hasPix, effectiveAmount]);

  useEffect(() => {
    if (tab !== 'pix' || !pixBrCode || !qrCanvasRef.current) return;
    void QRCode.toCanvas(qrCanvasRef.current, pixBrCode, {
      width: 176,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  }, [tab, pixBrCode]);

  const copyText = async (text: string, mode: 'key' | 'code') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode(null), 2400);
    } catch {
      // Clipboard API may be blocked inside restricted frames
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3">
      <div className="animate-pop-in flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-rose-300/35 bg-[#121938] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 fill-rose-400 text-rose-400" />
            <h2 className="font-display text-xl font-bold">Valeu Demais</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de apoio"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="custom-scroll flex-1 space-y-4 overflow-y-auto p-5 text-center">
          <p className="text-xs leading-relaxed text-sky-100 sm:text-sm">
            <strong>As Aventuras do Pássaro e o Céu de Doces é 100% gratuito!</strong> Seu apoio voluntário
            ajuda a criar novos jogos, níveis e personagens.
          </p>

          {/* Suggested Voluntary Amounts */}
          <div>
            <div className="mb-2 text-[11px] font-bold text-slate-300">
              Escolha um valor opcional
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SUPPORT_CONFIG.suggestedAmounts.map((amount) => {
                const active = customAmount.trim() === '' && selectedAmount === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => {
                      setCustomAmount('');
                      setSelectedAmount(amount);
                    }}
                    className={`rounded-xl py-2 font-display text-sm font-bold transition-transform active:scale-95 tabular-nums ${
                      active
                        ? 'bg-rose-400 text-slate-950 shadow-md'
                        : 'bg-slate-900/75 text-white hover:bg-slate-800'
                    }`}
                  >
                    R$ {amount}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-center gap-2">
              <label htmlFor="custom-amount" className="text-[11px] font-bold text-slate-300">
                Outro valor (R$):
              </label>
              <input
                id="custom-amount"
                type="number"
                min={1}
                step="0.5"
                inputMode="decimal"
                placeholder="Ex.: 15"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="w-24 rounded-lg border border-white/20 bg-slate-900/80 px-2.5 py-1 text-center font-display text-xs font-bold text-white outline-none focus:border-rose-300 tabular-nums"
              />
            </div>
          </div>

          {/* Payment Method Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900/80 p-1">
            <button
              type="button"
              onClick={() => setTab('pix')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'pix'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span>Pix</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('card')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'card'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <CreditCard className="h-4 w-4" />
              <span>Cartão de Crédito</span>
            </button>
          </div>

          {/* TAB: PIX */}
          {tab === 'pix' && hasPix && (
            <div className="space-y-3">
              {/* Scannable QR Code */}
              <div className="mx-auto flex w-fit flex-col items-center rounded-2xl bg-white p-2.5 shadow-lg">
                <canvas ref={qrCanvasRef} className="block rounded-lg" />
                <span className="mt-1.5 font-display text-xs font-bold text-slate-900 tabular-nums">
                  Pix de R$ {effectiveAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>

              {/* Primary Action: Copy EMV Pix Copia e Cola */}
              <button
                type="button"
                onClick={() => void copyText(pixBrCode, 'code')}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300"
              >
                {copiedMode === 'code' ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Código Pix copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copiar Pix Copia e Cola</span>
                  </>
                )}
              </button>

              {/* Backup: Raw Phone Pix Key */}
              <div className="rounded-2xl border border-white/12 bg-slate-900/70 p-3 text-left">
                <div className="text-[11px] font-bold text-emerald-300">
                  Ou use a chave Pix · {SUPPORT_CONFIG.pixKeyType}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="select-all font-mono text-sm font-bold text-white tabular-nums">
                    {SUPPORT_CONFIG.pixKey}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(SUPPORT_CONFIG.pixKey, 'key')}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 font-display text-xs font-bold text-white hover:bg-white/25"
                  >
                    {copiedMode === 'key' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CREDIT CARD */}
          {tab === 'card' && (
            <div className="space-y-3">
              {safeUrl ? (
                <>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-indigo-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:brightness-105"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>
                      Pagar R$ {effectiveAmount.toFixed(2).replace('.', ',')} no Cartão
                    </span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-200">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Checkout seguro criptografado do provedor</span>
                  </p>
                </>
              ) : (
                <div className="rounded-2xl border border-sky-300/30 bg-slate-900/75 p-4 text-left">
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-sky-300">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Pagamento seguro com cartão</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">
                    Por segurança, dados de cartão de crédito nunca são digitados
                    direto dentro do jogo — eles precisam passar por um checkout
                    oficial protegido (como <strong>Mercado Pago</strong>,{' '}
                    <strong>Stripe</strong>, <strong>LivePix</strong> ou{' '}
                    <strong>PayPal</strong>).
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-amber-200">
                    Para ativar o cartão aqui, mande seu <strong>link de pagamento</strong>{' '}
                    no chat que ele será ligado imediatamente nesta aba. Enquanto isso,
                    o <strong>Pix</strong> acima já funciona normalmente!
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Obrigado por jogar! Voltar ao jogo é sempre grátis.
          </p>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-white/12 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-white/20"
          >
            Voltar ao Jogo
          </button>
        </div>
      </div>
    </div>
  );
}
