import { useState } from 'react';
import { Check, Copy, Download, Monitor, Smartphone, X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

const PUBLIC_APP_URL = 'https://ais-pre-d5kqdobjgqlqbnp6vb5lzh-616129708019.us-west1.run.app';

function getInstallUrl(): string {
  if (typeof window === 'undefined') return PUBLIC_APP_URL;
  const { origin, pathname, hostname } = window.location;
  if (hostname.includes('ais-dev-')) {
    return `${origin.replace('ais-dev-', 'ais-pre-')}${pathname}`;
  }
  return `${origin}${pathname}`;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, inIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [tryingInstall, setTryingInstall] = useState(false);
  const [showManualSteps, setShowManualSteps] = useState(false);

  const shareUrl = getInstallUrl();
  const chromeIntentUrl = (() => {
    try {
      const parsed = new URL(shareUrl);
      return `intent://${parsed.host}${parsed.pathname}${parsed.search}#Intent;scheme=${parsed.protocol.replace(':', '')};package=com.android.chrome;end`;
    } catch {
      return shareUrl;
    }
  })();

  const handleClick = async () => {
    gameAudio.click();
    setShowManualSteps(false);
    if (isInstallable && !isInstalled) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleDirectDownload = async () => {
    gameAudio.click();
    setTryingInstall(true);
    try {
      const accepted = await install();
      if (accepted) {
        setShowGuide(false);
        return;
      }
      setShowManualSteps(true);
    } finally {
      setTryingInstall(false);
    }
  };

  const handleCopyLink = async () => {
    gameAudio.click();
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`flex items-center justify-center gap-2 rounded-2xl border border-emerald-200/60 bg-emerald-400 font-display font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300 ${
          compact ? 'h-10 px-3 text-xs whitespace-nowrap' : 'h-11 w-full px-4 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Instalar App</span>
      </button>

      {showGuide && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="animate-pop-in flex max-h-[90dvh] w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-emerald-300/35 bg-[#0f1d3a] text-left text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-emerald-300" />
                <h3 className="font-display text-base font-bold leading-tight">Instalar As Aventuras do Pássaro e o Céu de Doces</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar janela de instalação"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto p-5 text-sm leading-relaxed text-sky-100">
              {/* Primary Action Section */}
              <div className="rounded-2xl border border-emerald-300/50 bg-emerald-500/15 p-3.5 text-center">
                <div className="font-display text-base font-bold text-emerald-200">
                  {isInstalled ? 'Já Instalado!' : 'Instalar no Aparelho'}
                </div>
                <p className="mt-1 text-xs text-slate-100">
                  {isInstalled
                    ? 'As Aventuras do Pássaro e o Céu de Doces já está instalado na sua tela inicial!'
                    : isInstallable
                      ? 'Toque abaixo para instalar o jogo direto na tela inicial em 1 toque.'
                      : isInAppBrowser && isAndroid
                        ? 'Você abriu pelo aplicativo de mensagem. Toque abaixo para instalar direto no navegador do celular.'
                        : inIframe
                          ? 'Toque abaixo para abrir em tela cheia e instalar direto no seu aparelho.'
                          : 'Toque em Instalar agora ou use o menu do seu navegador logo abaixo.'}
                </p>

                {!isInstalled && (
                  isInAppBrowser && isAndroid && !isInstallable ? (
                    <a
                      href={chromeIntentUrl}
                      className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300"
                    >
                      <Download className="h-4 w-4" />
                      <span>Instalar no Celular</span>
                    </a>
                  ) : inIframe && !isInstallable ? (
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300"
                    >
                      <Download className="h-4 w-4" />
                      <span>Abrir e Instalar</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={tryingInstall}
                      onClick={() => void handleDirectDownload()}
                      className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300 disabled:opacity-70"
                    >
                      <Download className="h-4 w-4" />
                      <span>{tryingInstall ? 'Preparando...' : 'Instalar Agora'}</span>
                    </button>
                  )
                )}

                {showManualSteps && !isInstalled && (
                  <p className="mt-2.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-[11px] font-bold text-emerald-100">
                    {isIOS
                      ? 'No iPhone/iPad: toque em Compartilhar (quadrado com seta) e escolha Adicionar à Tela de Início.'
                      : isAndroid
                        ? 'Toque nos 3 pontinhos ⋮ lá em cima e escolha Instalar aplicativo (ou Adicionar à tela inicial).'
                        : 'No computador: clique no ícone de instalar na barra de endereço lá em cima.'}
                  </p>
                )}
              </div>

              <div className={`rounded-2xl p-3 ${isAndroid || (showManualSteps && !isIOS) ? 'border border-emerald-300/55 bg-emerald-500/15' : 'bg-slate-900/65'}`}>
                <div className="flex items-center gap-2 font-display text-sm font-bold text-emerald-300">
                  <Smartphone className="h-4 w-4" />
                  <span>Android (direto na tela)</span>
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  Toque nos 3 pontinhos <strong>⋮</strong> do navegador e escolha{' '}
                  <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.
                  Funciona em tela cheia e na vertical!
                </p>
              </div>

              <div className={`rounded-2xl p-3 ${isIOS ? 'border border-sky-300/50 bg-sky-500/15' : 'bg-slate-900/65'}`}>
                <div className="flex items-center gap-2 font-display text-sm font-bold text-sky-300">
                  <Smartphone className="h-4 w-4" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  Toque em <strong>Compartilhar</strong> na barra inferior e escolha{' '}
                  <strong>Adicionar à Tela de Início</strong>.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-900/65 p-3">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-amber-300">
                  <Monitor className="h-4 w-4" />
                  <span>Computador (Chrome / Edge)</span>
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  Clique no ícone de instalar na barra de endereço para colocar o jogo direto na
                  área de trabalho.
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-slate-950/60 px-3 py-2">
                <span className="truncate text-[11px] text-slate-300">{shareUrl}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 font-display text-xs font-bold text-white hover:bg-white/25"
                >
                  {copiedLink ? (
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

            <div className="border-t border-white/10 px-5 py-3">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full rounded-2xl bg-amber-400 py-2.5 font-display text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
