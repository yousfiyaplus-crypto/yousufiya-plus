"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Menu, Search, ShieldCheck, X } from "lucide-react";
import type { Category } from "@/lib/db";

interface HeaderProps {
  categories: Category[];
  activeSlug?: string;
  facebookUrl: string;
  todayDate: string;
}

export default function Header({
  categories,
  activeSlug,
  facebookUrl,
  todayDate,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    setMenuOpen(false);
  };

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-inner">
          <div className="utility-meta">
            <span>
              <Calendar size={14} />
              {todayDate}
            </span>
            <span>
              <MapPin size={14} />
              اليوسفية - بغداد، العراق
            </span>
          </div>
          <div className="utility-actions">
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="utility-link fb-link"
              id="header-fb-link"
            >
              صفحتنا على فيسبوك
            </a>
            <Link href="/admin" className="utility-link" id="header-admin-link">
              <ShieldCheck size={14} />
              لوحة التحكم
            </Link>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-main">
          <Link href="/" className="brand-logo" id="brand-logo-link">
            <div className="brand-mark">ي+</div>
            <div className="brand-text">
              <div className="brand-title">
                يوسفية <span>بلس</span>
              </div>
              <p>نبض اليوسفية والعراق لحظة بلحظة</p>
            </div>
          </Link>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="فتح القائمة"
            onClick={() => setMenuOpen((prev) => !prev)}
            id="mobile-menu-toggle"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <nav className={`nav-links ${menuOpen ? "open" : ""}`} aria-label="الأقسام الرئيسية">
            <Link
              href="/"
              className={`nav-link ${!activeSlug ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              الرئيسية
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className={`nav-link ${activeSlug === cat.slug ? "active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                {cat.name}
              </Link>
            ))}
          </nav>

          <form className="header-search" onSubmit={handleSearch} role="search">
            <input
              type="search"
              placeholder="ابحث في الأخبار..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="بحث في الأخبار"
              id="header-search-input"
            />
            <button type="submit" aria-label="تنفيذ البحث" id="header-search-submit">
              <Search size={16} />
            </button>
          </form>
        </div>
      </header>
    </>
  );
}
