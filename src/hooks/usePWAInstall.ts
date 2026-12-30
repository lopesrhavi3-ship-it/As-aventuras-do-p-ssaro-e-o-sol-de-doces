import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let cachedPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) fn();
}

export function initPWAInstallCapture() {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    cachedPrompt = null;
    notifyListeners();
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedPrompt
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [inIframe, setInIframe] = useState(false);

  useEffect(() => {
    initPWAInstallCapture();

    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const ua = window.navigator.userAgent || '';
    const lowerUa = ua.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(lowerUa));
    setIsAndroid(/android/.test(lowerUa));
    setIsInAppBrowser(
      /(fban|fbav|instagram|whatsapp|tiktok|bytedance|line\/|twitter|snapchat|wv\)|; wv\))/i.test(ua)
    );

    try {
      setInIframe(window.self !== window.top);
    } catch {
      setInIframe(true);
    }

    const sync = () => {
      setDeferredPrompt(cachedPrompt);
      setIsInstalled(checkStandalone());
    };

    listeners.add(sync);
    sync();

    return () => {
      listeners.delete(sync);
    };
  }, []);

  const install = async () => {
    let promptEvent = cachedPrompt || deferredPrompt;
    if (!promptEvent) {
      // Wait briefly in case Chrome fires beforeinstallprompt right after SW activation
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          listeners.delete(onReady);
          resolve();
        }, 900);
        const onReady = () => {
          if (cachedPrompt) {
            window.clearTimeout(timer);
            listeners.delete(onReady);
            resolve();
          }
        };
        listeners.add(onReady);
      });
      promptEvent = cachedPrompt;
    }
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        cachedPrompt = null;
        setDeferredPrompt(null);
        setIsInstalled(true);
        notifyListeners();
        return true;
      }
      return false;
    } catch {
      cachedPrompt = null;
      setDeferredPrompt(null);
      notifyListeners();
      return false;
    }
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    inIframe,
    install,
  };
}
