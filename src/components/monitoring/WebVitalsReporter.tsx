"use client";

import { useEffect } from "react";

function rateMetric(metric: "LCP" | "CLS", value: number): "good" | "needs-improvement" | "poor" {
  if (metric === "LCP") {
    if (value <= 2500) return "good";
    if (value <= 4000) return "needs-improvement";
    return "poor";
  }
  if (value <= 0.1) return "good";
  if (value <= 0.25) return "needs-improvement";
  return "poor";
}

function sendVital(metric: "LCP" | "CLS", value: number) {
  const payload = JSON.stringify({
    metric,
    value,
    rating: rateMetric(metric, value),
    path: window.location.pathname,
  });

  if (typeof navigator.sendBeacon === "function") {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/vitals", blob);
    return;
  }

  void fetch("/api/vitals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

/**
 * Lightweight, zero-dependency, same-origin Core Web Vitals observer (LCP & CLS).
 * Preserves strict CSP with zero third-party telemetry scripts.
 */
export function WebVitalsReporter() {
  useEffect(() => {
    if (typeof PerformanceObserver === "undefined") {
      return;
    }

    let lcpValue = 0;
    let clsValue = 0;
    let reported = false;

    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const latest = entries[entries.length - 1];
      if (latest) {
        lcpValue = latest.startTime;
      }
    });

    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
        if (!shift.hadRecentInput && typeof shift.value === "number") {
          clsValue += shift.value;
        }
      }
    });

    try {
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
      clsObserver.observe({ type: "layout-shift", buffered: true });
    } catch {
      return;
    }

    const flush = () => {
      if (reported) return;
      reported = true;
      if (lcpValue > 0) sendVital("LCP", lcpValue);
      sendVital("CLS", clsValue);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", flush);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", flush);
      lcpObserver.disconnect();
      clsObserver.disconnect();
    };
  }, []);

  return null;
}
