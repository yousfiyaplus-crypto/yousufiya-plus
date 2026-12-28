"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function formatBaghdadTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-IQ", {
      timeZone: "Asia/Baghdad",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date);
  } catch {
    return "";
  }
}

export default function LiveClock() {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const tick = () => setTime(formatBaghdadTime(new Date()));
    const init = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(interval);
    };
  }, []);

  return (
    <span className="live-clock" aria-label="توقيت بغداد المحلي">
      <Clock size={12} aria-hidden="true" />
      <span suppressHydrationWarning>{time || "بغداد"}</span>
    </span>
  );
}
