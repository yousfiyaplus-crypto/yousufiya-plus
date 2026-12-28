"use client";

import React, { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { formatArabicNumber } from "@/lib/format";

interface PollOption {
  id: string;
  label: string;
  baseVotes: number;
}

const POLL_OPTIONS: PollOption[] = [
  { id: "roads", label: "تطوير الطرق والإنارة والخدمات البلدية", baseVotes: 142 },
  { id: "irrigation", label: "دعم المزارعين وتنظيف القنوات الإروائية", baseVotes: 98 },
  { id: "education", label: "تأهيل المدارس ومختبرات الحاسوب", baseVotes: 76 },
  { id: "markets", label: "تنظيم الأسواق المحلية ودعم المشاريع", baseVotes: 54 },
];

const STORAGE_KEY = "yp_poll_choice_v1";

export default function ReaderPoll() {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) setSelected(stored);
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const handleVote = (optionId: string) => {
    setSelected(optionId);
    try {
      localStorage.setItem(STORAGE_KEY, optionId);
    } catch {
      // ignore
    }
  };

  const resetVote = () => {
    setSelected(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const totalVotes =
    POLL_OPTIONS.reduce((sum, o) => sum + o.baseVotes, 0) + (selected ? 1 : 0);

  return (
    <div className="sidebar-widget">
      <h3 className="widget-title">
        <BarChart3 size={18} color="var(--crimson)" aria-hidden="true" />
        استطلاع رأي القراء
      </h3>

      <p className="poll-question">
        ما هو الملف الخدمي الأهم الذي تراه أولوية في قضاء اليوسفية حالياً؟
      </p>

      <div className="poll-options">
        {POLL_OPTIONS.map((opt) => {
          const votes = opt.baseVotes + (selected === opt.id ? 1 : 0);
          const pct = Math.round((votes / totalVotes) * 100);
          const isPicked = selected === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              className={`poll-option-btn ${isPicked ? "selected" : ""}`}
              onClick={() => handleVote(opt.id)}
              aria-pressed={isPicked}
            >
              {selected && (
                <span
                  className="poll-bar-fill"
                  style={{ width: `${pct}%` }}
                  aria-hidden="true"
                />
              )}
              <span className="poll-option-text">{opt.label}</span>
              {selected && (
                <span className="poll-option-pct">{pct}%</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="poll-footer">
        <span className="tabular-nums">
          إجمالي المشاركين: {formatArabicNumber(totalVotes)}
        </span>
        {selected && (
          <button type="button" className="poll-reset-btn" onClick={resetVote}>
            تغيير التصويت
          </button>
        )}
      </div>
    </div>
  );
}
