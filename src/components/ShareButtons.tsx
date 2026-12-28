"use client";

import React, { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export default function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const getUrl = () => (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const shareFacebook = () => {
    const url = encodeURIComponent(getUrl());
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, "_blank");
  };

  const shareWhatsApp = () => {
    const text = encodeURIComponent(`${title}\n${getUrl()}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  return (
    <div className="share-bar">
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          fontWeight: 700,
          color: "var(--navy)",
          fontSize: "0.9rem",
        }}
      >
        <Share2 size={16} />
        مشاركة الخبر:
      </span>
      <div className="share-buttons">
        <button type="button" className="share-btn fb" onClick={shareFacebook}>
          فيسبوك
        </button>
        <button type="button" className="share-btn wa" onClick={shareWhatsApp}>
          واتساب
        </button>
        <button type="button" className="share-btn" onClick={handleCopy} id="copy-article-link">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "تم النسخ" : "نسخ الرابط"}
        </button>
      </div>
    </div>
  );
}
