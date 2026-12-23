(function (global) {
  'use strict';

  function initPWA(options = {}) {
    const installBtn = options.installBtn || null;
    const offlineBadge = options.offlineBadge || null;
    const onConnectivityChange =
      typeof options.onConnectivityChange === 'function' ? options.onConnectivityChange : () => {};

    let deferredPrompt = null;

    // Register Service Worker only over HTTP(S) so file:// opens cleanly without errors
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      global.location &&
      (global.location.protocol === 'https:' || global.location.protocol === 'http:')
    ) {
      global.addEventListener('load', () => {
        const hadController = Boolean(navigator.serviceWorker.controller);
        let reloaded = false;

        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (hadController && !reloaded) {
            reloaded = true;
            global.location.reload();
          }
        });

        navigator.serviceWorker
          .register('./sw.js', { updateViaCache: 'none' })
          .then((reg) => reg.update().catch(() => {}))
          .catch(() => {});
      });
    }

    // Handle native PWA install prompt
    global.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) {
        installBtn.classList.remove('hidden');
        installBtn.classList.add('flex');
      }
    });

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } finally {
          deferredPrompt = null;
          installBtn.classList.add('hidden');
          installBtn.classList.remove('flex');
        }
      });
    }

    global.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      if (installBtn) {
        installBtn.classList.add('hidden');
        installBtn.classList.remove('flex');
      }
    });

    // Track online / offline state for UI indicator and Bandcamp fallback
    function syncConnectivity() {
      const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
      if (offlineBadge) {
        offlineBadge.classList.toggle('hidden', online);
        offlineBadge.classList.toggle('inline-flex', !online);
      }
      onConnectivityChange(online);
    }

    global.addEventListener('online', syncConnectivity);
    global.addEventListener('offline', syncConnectivity);
    syncConnectivity();
  }

  const PWAModule = { initPWA };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.PWA = PWAModule;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PWAModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
