import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Cast,
  Check,
  Copy,
  Gamepad2,
  Radar,
  RefreshCw,
  Smartphone,
  Tv,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { gameAudio } from '../game/audio';
import { generateTvCode, NearbyTvDevice, normalizeTvCode } from '../game/tvMirrorTypes';

interface TvMirrorModalProps {
  gamepadConnected: boolean;
  gamepadLabel: string;
  onOpenTvMode: (code: string) => void;
  onOpenControllerMode: (code: string) => void;
  onClose: () => void;
}

interface NetworkStatus {
  online: boolean;
  label: string;
  isWifi: boolean;
}

function readNetworkStatus(): NetworkStatus {
  if (typeof navigator === 'undefined') {
    return { online: true, label: 'Online', isWifi: false };
  }
  if (!navigator.onLine) {
    return { online: false, label: 'Sem internet / Wi-Fi desligado', isWifi: false };
  }
  const conn = (navigator as unknown as {
    connection?: { type?: string; effectiveType?: string };
  }).connection;
  const connType = conn?.type?.toLowerCase() || '';
  if (connType === 'wifi') {
    return { online: true, label: 'Conectado no Wi-Fi', isWifi: true };
  }
  if (connType === 'ethernet') {
    return { online: true, label: 'Conectado via cabo (Rede Local)', isWifi: true };
  }
  if (connType === 'cellular') {
    return { online: true, label: `Dados móveis (${conn?.effectiveType?.toUpperCase() || '4G'})`, isWifi: false };
  }
  return {
    online: true,
    label: conn?.effectiveType ? `Online (${conn.effectiveType.toUpperCase()})` : 'Online na rede',
    isWifi: true,
  };
}

export function TvMirrorModal({
  gamepadConnected,
  gamepadLabel,
  onOpenTvMode,
  onOpenControllerMode,
  onClose,
}: TvMirrorModalProps) {
  const [code, setCode] = useState<string>(() => generateTvCode());
  const [joinCode, setJoinCode] = useState<string>('');
  const [tab, setTab] = useState<'tv' | 'phone'>('tv');
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [netStatus, setNetStatus] = useState<NetworkStatus>(() => readNetworkStatus());
  const [nearbyTvs, setNearbyTvs] = useState<NearbyTvDevice[]>([]);
  const [scanning, setScanning] = useState<boolean>(false);
  const [castHint, setCastHint] = useState<string | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const baseUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://ais-pre-d5kqdobjgqlqbnp6vb5lzh-616129708019.us-west1.run.app';
    const { origin, pathname, hostname } = window.location;
    if (hostname.includes('ais-dev-')) {
      return `${origin.replace('ais-dev-', 'ais-pre-')}${pathname}`;
    }
    return `${origin}${pathname}`;
  }, []);

  const tvUrl = `${baseUrl}?tv=${code}`;
  const controllerUrl = `${baseUrl}?controle=${code}`;
  const activeQrUrl = tab === 'tv' ? tvUrl : controllerUrl;

  const scanNearbyTvs = useCallback(async () => {
    setScanning(true);
    try {
      const res = await fetch('/api/tv/nearby', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { devices?: NearbyTvDevice[] };
      setNearbyTvs(Array.isArray(data.devices) ? data.devices : []);
    } catch {
      // Offline or unreachable server
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    const syncNet = () => setNetStatus(readNetworkStatus());
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);
    const conn = (navigator as unknown as {
      connection?: { addEventListener?: (e: string, fn: () => void) => void; removeEventListener?: (e: string, fn: () => void) => void };
    }).connection;
    conn?.addEventListener?.('change', syncNet);

    void scanNearbyTvs();
    const timer = window.setInterval(() => void scanNearbyTvs(), 3500);

    return () => {
      window.removeEventListener('online', syncNet);
      window.removeEventListener('offline', syncNet);
      conn?.removeEventListener?.('change', syncNet);
      window.clearInterval(timer);
    };
  }, [scanNearbyTvs]);

  useEffect(() => {
    if (!qrCanvasRef.current) return;
    void QRCode.toCanvas(qrCanvasRef.current, activeQrUrl, {
      width: 176,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  }, [activeQrUrl]);

  const handleNativeCast = async () => {
    gameAudio.click();
    setCastHint(null);
    const PresReq = (window as unknown as {
      PresentationRequest?: new (urls: string[]) => { start: () => Promise<unknown> };
    }).PresentationRequest;
    if (PresReq) {
      try {
        const req = new PresReq([tvUrl]);
        await req.start();
        return;
      } catch {
        setCastHint('Nenhuma TV Cast encontrada agora. Use o botão Procurar acima ou o QR da TV.');
        return;
      }
    }
    setCastHint('No celular, use Transmitir / Smart View / AirPlay ou abra o QR da TV na sua Smart TV.');
  };

  const handleCopy = async (text: string, kind: 'code' | 'link') => {
    gameAudio.click();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2200);
    } catch {
      // Ignore restricted clipboard frames
    }
  };

  const handleJoinAsController = () => {
    const clean = normalizeTvCode(joinCode || code);
    if (clean.length < 3) return;
    gameAudio.click();
    onOpenControllerMode(clean);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2.5">
      <div className="animate-pop-in flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border border-cyan-300/40 bg-[#0b1933] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-sky-500/15 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/45 bg-cyan-400/20 text-cyan-200">
              <Tv className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold leading-tight truncate">
                Espelhar na TV (Wi-Fi)
              </h2>
              <p className="text-[11px] font-semibold text-cyan-200/90 truncate">
                Smart TV + Controle no Celular ou Console
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar espelhamento na TV"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="custom-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
          {/* Live Same-Wi-Fi TV Radar */}
          <div className="rounded-2xl border border-cyan-300/40 bg-slate-950/65 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {netStatus.online ? (
                  <Wifi className={`h-4 w-4 shrink-0 ${netStatus.isWifi ? 'text-emerald-300' : 'text-amber-300'}`} />
                ) : (
                  <WifiOff className="h-4 w-4 shrink-0 text-rose-300" />
                )}
                <div className="min-w-0">
                  <div className="font-display text-xs font-bold text-white truncate">
                    {netStatus.label}
                  </div>
                  <div className="text-[10px] text-cyan-200/85">
                    Detectando TVs abertas na mesma rede...
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void scanNearbyTvs()}
                disabled={scanning}
                className="flex h-8 shrink-0 items-center gap-1 rounded-xl border border-cyan-300/40 bg-cyan-500/20 px-2.5 font-display text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-60"
              >
                <Radar className={`h-3.5 w-3.5 ${scanning ? 'animate-spin' : ''}`} />
                <span>{scanning ? 'Buscando' : 'Procurar'}</span>
              </button>
            </div>

            {/* Real Detected TVs on this Wi-Fi */}
            <div className="mt-2.5 space-y-1.5">
              {nearbyTvs.length > 0 ? (
                nearbyTvs.map((tv) => (
                  <button
                    key={tv.code}
                    type="button"
                    onClick={() => {
                      gameAudio.click();
                      onOpenControllerMode(tv.code);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-300/50 bg-emerald-500/15 px-3 py-2 text-left transition-transform active:scale-98 hover:bg-emerald-500/25"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Tv className="h-5 w-5 shrink-0 text-emerald-300" />
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-white truncate">
                          {tv.label} · {tv.code}
                        </div>
                        <div className="text-[10px] font-semibold text-emerald-200/90">
                          {tv.controllersCount} controle(s) · Toque para conectar
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-400 px-2.5 py-1 font-display text-[10px] font-bold text-slate-950">
                      Conectar
                    </span>
                  </button>
                ))
              ) : (
                <div className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-[11px] leading-snug text-slate-300">
                  Nenhuma TV aberta nesta rede ainda. Abra o jogo na Smart TV usando o <strong>QR da TV</strong> abaixo que ela aparece aqui automaticamente!
                </div>
              )}
            </div>

            {/* Native Cast / Wireless Display Trigger */}
            <button
              type="button"
              onClick={() => void handleNativeCast()}
              className="mt-2.5 flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-sky-300/40 bg-sky-500/20 font-display text-xs font-bold text-sky-100 hover:bg-sky-500/30"
            >
              <Cast className="h-3.5 w-3.5" />
              <span>Transmitir para TV Sem Fio (Cast)</span>
            </button>
            {castHint && (
              <p className="mt-1.5 text-center text-[10px] font-semibold text-amber-200">
                {castHint}
              </p>
            )}
            <p className="mt-2 text-[10px] leading-snug text-slate-400">
              Por privacidade, navegadores não mostram nomes de roteadores Wi-Fi vizinhos — a busca detecta TVs abertas na sua própria rede.
            </p>
          </div>

          {/* Pairing Code Banner */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300/45 bg-slate-950/65 px-3.5 py-2.5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200/90">
                Código da sua TV
              </div>
              <div className="font-mono text-2xl font-extrabold tracking-[0.2em] text-amber-300">
                {code}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCode(generateTvCode())}
                title="Gerar novo código"
                aria-label="Gerar novo código"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-sky-200 hover:bg-white/20"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleCopy(code, 'code')}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-amber-400 px-3 font-display text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                {copied === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied === 'code' ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
          </div>

          {/* QR Switcher: TV vs Phone Controller */}
          <div className="rounded-2xl border border-white/15 bg-slate-900/70 p-3">
            <div className="mb-3 flex gap-1 rounded-xl bg-slate-950/75 p-1">
              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setTab('tv');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 font-display text-xs font-bold transition-colors ${
                  tab === 'tv' ? 'bg-cyan-400 text-slate-950' : 'text-slate-200 hover:text-white'
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                <span>QR da TV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setTab('phone');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 font-display text-xs font-bold transition-colors ${
                  tab === 'phone' ? 'bg-emerald-400 text-slate-950' : 'text-slate-200 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>QR do Controle</span>
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="rounded-2xl bg-white p-2.5 shadow-lg">
                <canvas ref={qrCanvasRef} className="block h-[164px] w-[164px]" />
              </div>
              <p className="mt-2.5 text-xs font-semibold text-sky-100 leading-snug">
                {tab === 'tv'
                  ? 'Abra este link ou aponte a câmera na Smart TV (mesmo Wi-Fi) para exibir o jogo na TV.'
                  : 'Aponte a câmera do celular para usar o celular como controle remoto da TV!'}
              </p>

              <div className="mt-2.5 flex w-full items-center gap-2 rounded-xl border border-white/15 bg-slate-950/70 px-2.5 py-1.5">
                <span className="min-w-0 flex-1 truncate text-left font-mono text-[10px] text-slate-300">
                  {activeQrUrl}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(activeQrUrl, 'link')}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-display text-[11px] font-bold text-white hover:bg-white/25"
                >
                  {copied === 'link' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-300" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 1-Tap Role Buttons */}
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => {
                gameAudio.click();
                onOpenTvMode(code);
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-cyan-300"
            >
              <Tv className="h-4 w-4" />
              <span>Abrir Modo TV Neste Aparelho</span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.click();
                onOpenControllerMode(code);
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-sm font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300"
            >
              <Smartphone className="h-4 w-4" />
              <span>Usar Este Celular como Controle</span>
            </button>
          </div>

          {/* Join an existing TV Code */}
          <div className="rounded-2xl border border-white/12 bg-slate-900/65 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-bold text-emerald-300">
              <Wifi className="h-3.5 w-3.5" />
              <span>Já abriu o jogo na TV? Digite o código</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeTvCode(e.target.value))}
                placeholder={`Ex.: ${code}`}
                className="min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 font-mono text-sm font-bold uppercase tracking-widest text-white placeholder:text-slate-400 outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={handleJoinAsController}
                className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Conectar
              </button>
            </div>
          </div>

          {/* Console Controller Status */}
          <div
            className={`flex items-start gap-2.5 rounded-2xl border p-3 text-xs ${
              gamepadConnected
                ? 'border-emerald-300/50 bg-emerald-500/15 text-emerald-100'
                : 'border-white/12 bg-slate-900/65 text-slate-200'
            }`}
          >
            <Gamepad2
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                gamepadConnected ? 'text-emerald-300' : 'text-amber-300'
              }`}
            />
            <div className="leading-snug">
              <div className="font-display font-bold text-white">
                {gamepadConnected
                  ? `Controle conectado: ${gamepadLabel}`
                  : 'Controle de Console (Xbox, PlayStation, Switch)'}
              </div>
              <p className="mt-0.5 text-[11px] opacity-90">
                Conecte por Bluetooth ou cabo USB na TV, celular ou PC. Use o analógico/setas para mover,{' '}
                <strong>A / X / Gatilho</strong> para voar ou soltar bolha e{' '}
                <strong>Start / Options</strong> para pausar.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
