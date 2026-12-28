"use client";

import React, { useState } from "react";
import { Newspaper } from "lucide-react";

interface NewsImageProps {
  src: string;
  alt: string;
  loading?: "lazy" | "eager";
}

export default function NewsImage({ src, alt, loading = "lazy" }: NewsImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="news-image-fallback" role="img" aria-label={alt}>
        <Newspaper size={28} strokeWidth={1.6} aria-hidden="true" />
        <span>يوسفية بلس</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
