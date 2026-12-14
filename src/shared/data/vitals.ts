import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from "web-vitals";

// Real-user performance monitoring (perf toolkit item 30). Reports the five Core Web Vitals style metrics
// of every real page view to the gateway: POST {VITE_API_URL}/api/v1/rum/vitals (public, answers 204).
// Privacy: only the metric, the rating, the navigation type and location.pathname (no query string, no
// token, no user or account data) leave the browser.
const ENDPOINT = `${import.meta.env.VITE_API_URL ?? ""}/api/v1/rum/vitals`;
// 1 = report every page view (demo, dev). Lower it (for example 0.1) when traffic grows.
const SAMPLE_RATE = 1;

function send(metric: Metric) {
  const body = JSON.stringify({
    app: "dashboard",
    name: metric.name,
    value: Math.round(metric.value * 1000) / 1000,
    rating: metric.rating,
    path: location.pathname,
    nav_type: metric.navigationType,
    id: metric.id,
  });
  try {
    if (navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
    void fetch(ENDPOINT, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  } catch {
    /* monitoring must never break the app */
  }
}

export function reportVitals() {
  if (Math.random() >= SAMPLE_RATE) return;
  onTTFB(send);
  onFCP(send);
  onLCP(send);
  onCLS(send);
  onINP(send);
}
