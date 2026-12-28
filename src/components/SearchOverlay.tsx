"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";

const SUGGESTIONS = ["اليوسفية", "مشاريع", "الزراعة", "بغداد", "المدارس", "الأسواق"];

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export default function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const submitSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    setQuery("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch(query);
  };

  return (
    <div
      className="modal-backdrop align-top"
      role="dialog"
      aria-modal="true"
      aria-label="البحث في الأخبار"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <form onSubmit={handleSubmit} className="search-overlay-form" role="search">
          <Search size={20} color="var(--crimson)" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            placeholder="ابحث عن خبر، تقرير، أو موضوع..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="كلمة البحث"
            id="overlay-search-input"
          />
          <button type="submit" className="btn btn-primary" style={{ padding: "8px 14px" }}>
            بحث
            <ArrowLeft size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="search-close-btn"
            aria-label="إغلاق نافذة البحث"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </form>

        <div className="search-overlay-suggestions">
          <span className="search-suggestions-label">كلمات بحث شائعة:</span>
          <div className="suggestion-list">
            {SUGGESTIONS.map((term) => (
              <button
                key={term}
                type="button"
                className="suggestion-btn"
                onClick={() => submitSearch(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
