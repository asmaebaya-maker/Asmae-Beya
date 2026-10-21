import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Intercepteur global fetch pour l'environnement APK / Fichier Local (LAN)
if (typeof window !== "undefined") {
  const originalFetch = window.fetch;
  try {
    Object.defineProperty(window, 'fetch', {
      configurable: true,
      enumerable: true,
      writable: true,
      value: function (input: RequestInfo | URL, init?: RequestInit) {
        let url = typeof input === "string" ? input : input.toString();
        if (url.startsWith("/api/")) {
          const serverUrl = localStorage.getItem("gsgf_server_url") || "";
          if (serverUrl) {
            url = serverUrl.replace(/\/$/, "") + url;
          } else if (window.location.protocol === "file:") {
            // Rétrogradation par défaut pour l'environnement local/émulateur
            url = "http://127.0.0.1:3000" + url;
          }
        }
        return originalFetch(url, init);
      }
    });
  } catch (e) {
    console.warn("Could not intercept fetch via Object.defineProperty directly on window, trying prototype override:", e);
    try {
      const proto = Object.getPrototypeOf(window);
      if (proto && 'fetch' in proto) {
        Object.defineProperty(proto, 'fetch', {
          configurable: true,
          enumerable: true,
          writable: true,
          value: function (input: RequestInfo | URL, init?: RequestInit) {
            let url = typeof input === "string" ? input : input.toString();
            if (url.startsWith("/api/")) {
              const serverUrl = localStorage.getItem("gsgf_server_url") || "";
              if (serverUrl) {
                url = serverUrl.replace(/\/$/, "") + url;
              } else if (window.location.protocol === "file:") {
                url = "http://127.0.0.1:3000" + url;
              }
            }
            return originalFetch.call(window, url, init);
          }
        });
      }
    } catch (err) {
      console.error("Could not override fetch on prototype:", err);
    }
  }
}

// Register Service Worker for PWA compliance
if (typeof window !== "undefined" && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.log('SW registration note:', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

