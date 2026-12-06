'use client';

import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, WifiOff, Wifi, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'aurora_pwa_install_dismissed_until';
const DISMISS_DAYS = 7;

export const ServiceWorkerRegister: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [reconnectedToast, setReconnectedToast] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Register hardened Service Worker immediately (works even post-hydration)
    if ('serviceWorker' in navigator) {
      const registerSw = () => {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/' })
          .then((reg) => {
            reg.update().catch(() => {});
          })
          .catch(() => {
            // Silent fallback in unsupported private tabs
          });
      };

      if (document.readyState === 'complete') {
        registerSw();
      } else {
        window.addEventListener('load', registerSw, { once: true });
      }
    }

    // 2. Live Online / Offline connectivity awareness
    setIsOffline(!navigator.onLine);
    const handleOffline = () => {
      setIsOffline(true);
      setReconnectedToast(false);
    };
    const handleOnline = () => {
      setIsOffline(false);
      setReconnectedToast(true);
      window.setTimeout(() => setReconnectedToast(false), 3200);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    // 3. Check whether app is already installed in standalone mode or recently snoozed
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    let snoozed = false;
    try {
      const until = Number(window.localStorage.getItem(DISMISS_STORAGE_KEY) || '0');
      if (until > Date.now()) snoozed = true;
    } catch {
      // ignore storage errors
    }

    if (isStandalone || snoozed) {
      return () => {
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('online', handleOnline);
      };
    }

    // 4A. Android / Desktop Chrome / Edge native install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // 4B. iOS Safari Add-to-Home-Screen guide detection
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|chrome/.test(ua);
    let iosTimer: number | null = null;
    if (isIos && isSafari) {
      setIsIosSafari(true);
      iosTimer = window.setTimeout(() => {
        setShowInstallBanner(true);
      }, 3500);
    }

    const handleAppInstalled = () => {
      setShowInstallBanner(false);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (iosTimer) window.clearTimeout(iosTimer);
    };
  }, []);

  const handleDismiss = () => {
    setShowInstallBanner(false);
    setShowIosSteps(false);
    try {
      const snoozeUntil = Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000;
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(snoozeUntil));
    } catch {
      // ignore
    }
  };

  const handleNativeInstall = async () => {
    if (isIosSafari && !deferredPrompt) {
      setShowIosSteps((prev) => !prev);
      return;
    }
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setShowInstallBanner(false);
        setDeferredPrompt(null);
      }
    } catch {
      setShowInstallBanner(false);
    }
  };

  return (
    <>
      {/* Live Offline / Reconnected Connectivity Pill */}
      {isOffline && (
        <div
          role="status"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-full bg-amber-500/95 text-slate-950 text-[11px] font-black shadow-xl flex items-center gap-2 border border-amber-300/60 no-print"
        >
          <WifiOff className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Offline Mode — Local changes saved &amp; will auto-sync</span>
        </div>
      )}

      {!isOffline && reconnectedToast && (
        <div
          role="status"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-full bg-emerald-500/95 text-white text-[11px] font-black shadow-xl flex items-center gap-2 border border-emerald-300/50 no-print animate-fade-in"
        >
          <Wifi className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Back Online — Cloud Sync Resumed</span>
        </div>
      )}

      {/* Sleek Dismissible Install Aurora Pathshala App Prompt (Android / Desktop / iOS) */}
      {showInstallBanner && (
        <div className="fixed bottom-24 sm:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:w-[360px] z-[80] glass-floating rounded-[26px] p-4 border border-cyan-400/35 shadow-2xl no-print animate-fade-in">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl overflow-hidden border border-cyan-400/30 bg-[#05161A] flex items-center justify-center flex-shrink-0 shadow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192x192.png"
                alt="Aurora Pathshala"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-[var(--text-main)] flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                  <span className="truncate">Install Aurora Pathshala</span>
                </p>
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Dismiss install prompt"
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                Add to your Home Screen for full-screen native speed &amp; offline access.
              </p>

              {showIosSteps && isIosSafari && (
                <div className="mt-2.5 p-2.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[10.5px] text-[var(--text-main)] space-y-1.5">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <Share className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                    <span>
                      1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5 font-semibold">
                    <PlusSquare className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span>
                      2. Select <strong>Add to Home Screen</strong> &rarr; Tap <strong>Add</strong>
                    </span>
                  </p>
                </div>
              )}

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  className="px-4 py-1.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-[11px] font-black shadow inline-flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isIosSafari && !deferredPrompt
                      ? showIosSteps
                        ? 'Hide Guide'
                        : 'How to Install'
                      : 'Install App'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
