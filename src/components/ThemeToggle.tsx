"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

function getServerSnapshot(): "light" | "dark" {
  return "light";
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("yp_theme", next);
    } catch {
      // ignore storage errors
    }
    listeners.forEach((cb) => cb());
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="theme-toggle-btn"
      aria-label={
        theme === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"
      }
      title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
      suppressHydrationWarning
    >
      {theme === "dark" ? (
        <>
          <Sun size={13} aria-hidden="true" />
          {!compact && <span suppressHydrationWarning>نهاري</span>}
        </>
      ) : (
        <>
          <Moon size={13} aria-hidden="true" />
          {!compact && <span suppressHydrationWarning>ليلي</span>}
        </>
      )}
    </button>
  );
}
