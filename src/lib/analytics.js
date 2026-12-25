const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;

export function initAnalytics() {
  if (!GA_ID || window.__aldenAnalyticsInitialized) return;
  window.__aldenAnalyticsInitialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

export function trackPageView(path, title) {
  if (!GA_ID || typeof window.gtag !== 'function') return;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_title: title,
  });
}

export function initClientMonitoring() {
  if (window.__aldenMonitoringInitialized) return;
  window.__aldenMonitoringInitialized = true;

  const report = (payload) => {
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch((error) => {
      console.warn('Client error reporting failed', error);
    });
  };

  window.addEventListener('error', (event) => {
    report({
      type: 'window-error',
      message: event.message,
      stack: event.error?.stack,
      url: window.location.href,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    report({
      type: 'unhandled-rejection',
      message: event.reason?.message || String(event.reason),
      stack: event.reason?.stack,
      url: window.location.href,
    });
  });
}
