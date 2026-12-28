"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  ChevronLeft,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Category } from "@/lib/db";
import SearchOverlay from "@/components/SearchOverlay";
import ThemeToggle from "@/components/ThemeToggle";
import LiveClock from "@/components/LiveClock";
import { useBookmarks } from "@/components/BookmarksProvider";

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
  const [searchOpen, setSearchOpen] = useState(false);
  const { items: savedItems, openDrawer } = useBookmarks();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-inner">
          <div className="utility-meta">
            <LiveClock />
            <span className="utility-sep" aria-hidden="true">|</span>
            <span>{todayDate}</span>
            <span className="utility-sep" aria-hidden="true">|</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <MapPin size={12} aria-hidden="true" />
              اليوسفية، بغداد
            </span>
          </div>
          <div className="utility-actions">
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="utility-text-link utility-fb-link"
              id="header-fb-link"
            >
              فيسبوك
            </a>
            <Link href="/admin" className="utility-text-link" id="header-admin-link">
              <ShieldCheck size={13} aria-hidden="true" />
              الإدارة
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-main">
          <Link href="/" className="brand-logo" id="brand-logo-link">
            <span className="brand-mark" aria-hidden="true">ي+</span>
            <span className="brand-text">
              <span className="brand-title">
                يوسفية <span>بلس</span>
              </span>
              <span className="brand-sub">نبض اليوسفية والعراق</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="الأقسام الرئيسية">
            <Link href="/" className={`nav-link ${!activeSlug ? "active" : ""}`}>
              الرئيسية
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className={`nav-link ${activeSlug === cat.slug ? "active" : ""}`}
              >
                {cat.name}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-action-btn"
              onClick={openDrawer}
              aria-label="المقالات المحفوظة"
              id="header-bookmarks-trigger"
            >
              <Bookmark
                size={16}
                fill={savedItems.length > 0 ? "var(--crimson)" : "none"}
                color={savedItems.length > 0 ? "var(--crimson)" : "currentColor"}
                aria-hidden="true"
              />
              <span className="header-action-label">المحفوظات</span>
              {savedItems.length > 0 && (
                <span className="saved-count-dot">{savedItems.length}</span>
              )}
            </button>

            <button
              type="button"
              className="icon-action-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="فتح البحث"
              id="header-search-trigger"
            >
              <Search size={16} aria-hidden="true" />
              <span className="header-action-label">بحث</span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              id="mobile-menu-toggle"
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <nav
          className={`mobile-nav-drawer ${menuOpen ? "open" : ""}`}
          aria-label="القائمة الجانبية للجوال"
        >
          <Link
            href="/"
            className={`mobile-nav-link ${!activeSlug ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            <span>الرئيسية</span>
            <ChevronLeft size={16} aria-hidden="true" />
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className={`mobile-nav-link ${activeSlug === cat.slug ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <span>{cat.name}</span>
              <ChevronLeft size={16} aria-hidden="true" />
            </Link>
          ))}
          <div className="mobile-nav-meta">
            <ThemeToggle />
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="section-more"
            >
              صفحتنا على فيسبوك
            </a>
            <Link
              href="/admin"
              className="section-more"
              style={{ color: "var(--text-muted)", background: "var(--surface-subtle)" }}
              onClick={() => setMenuOpen(false)}
            >
              الإدارة
            </Link>
          </div>
        </nav>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
