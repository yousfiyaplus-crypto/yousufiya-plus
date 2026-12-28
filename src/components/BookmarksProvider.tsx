"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Clock, Trash2, X } from "lucide-react";
import NewsImage from "@/components/NewsImage";
import { formatArabicDate } from "@/lib/format";

export interface SavedArticleItem {
  id: number;
  title: string;
  image_url: string;
  category_name: string;
  published_at: string;
}

interface HistoryArticleItem extends SavedArticleItem {
  read_at: number;
}

interface BookmarksContextValue {
  items: SavedArticleItem[];
  isSaved: (id: number) => boolean;
  toggleSave: (item: SavedArticleItem) => void;
  removeSave: (id: number) => void;
  clearAll: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const STORAGE_KEY = "yp_saved_articles_v1";
const HISTORY_KEY = "yp_reading_history_v1";

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<SavedArticleItem[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryArticleItem[]>([]);
  const [activeTab, setActiveTab] = useState<"saved" | "history">("saved");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Hydrate from localStorage asynchronously to satisfy React 19 lint rules
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setItems(parsed);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Sync reading history whenever drawer opens
  useEffect(() => {
    if (!drawerOpen) return;
    const id = setTimeout(() => {
      try {
        const raw = localStorage.getItem(HISTORY_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setHistoryItems(parsed.slice(0, 20));
        } else {
          setHistoryItems([]);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(id);
  }, [drawerOpen]);

  const persist = useCallback((next: SavedArticleItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const isSaved = useCallback(
    (id: number) => items.some((a) => a.id === id),
    [items]
  );

  const toggleSave = useCallback((item: SavedArticleItem) => {
    setItems((prev) => {
      const exists = prev.some((a) => a.id === item.id);
      const next = exists ? prev.filter((a) => a.id !== item.id) : [item, ...prev];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeSave = useCallback(
    (id: number) => {
      persist(items.filter((a) => a.id !== id));
    },
    [items, persist]
  );

  const clearAll = useCallback(() => persist([]), [persist]);

  const clearHistory = useCallback(() => {
    setHistoryItems([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <BookmarksContext.Provider
      value={{
        items,
        isSaved,
        toggleSave,
        removeSave,
        clearAll,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
      }}
    >
      {children}

      {drawerOpen && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="المقالات المحفوظة وسجل القراءة"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="drawer-panel">
            <div className="drawer-header">
              <h2>
                {activeTab === "saved" ? (
                  <>
                    <Bookmark
                      size={18}
                      color="var(--crimson)"
                      fill="var(--crimson)"
                      aria-hidden="true"
                    />
                    مكتبتي ({items.length})
                  </>
                ) : (
                  <>
                    <Clock size={18} color="var(--crimson)" aria-hidden="true" />
                    سجل القراءة ({historyItems.length})
                  </>
                )}
              </h2>
              <button
                type="button"
                className="search-close-btn"
                aria-label="إغلاق القائمة"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="drawer-tabs" role="tablist" aria-label="عرض المكتبة">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "saved"}
                className={`drawer-tab-btn ${activeTab === "saved" ? "active" : ""}`}
                onClick={() => setActiveTab("saved")}
              >
                المحفوظات ({items.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "history"}
                className={`drawer-tab-btn ${activeTab === "history" ? "active" : ""}`}
                onClick={() => setActiveTab("history")}
              >
                قرأتها مؤخراً ({historyItems.length})
              </button>
            </div>

            <div className="drawer-body">
              {activeTab === "saved" ? (
                items.length === 0 ? (
                  <div className="empty-state-box" style={{ padding: "40px 18px" }}>
                    <Bookmark
                      size={32}
                      color="var(--text-light)"
                      style={{ margin: "0 auto 12px" }}
                      aria-hidden="true"
                    />
                    <h3>قائمتك فارغة حالياً</h3>
                    <p>
                      اضغط على أيقونة الحفظ في أي خبر لقراءته لاحقاً في أي وقت.
                    </p>
                  </div>
                ) : (
                  items.map((item) => (
                    <div key={item.id} className="saved-item-card">
                      <Link
                        href={`/article/${item.id}`}
                        className="saved-item-thumb"
                        onClick={() => setDrawerOpen(false)}
                      >
                        <NewsImage src={item.image_url} alt={item.title} />
                      </Link>
                      <div style={{ minWidth: 0 }}>
                        <span className="drawer-item-kicker">
                          {item.category_name}
                        </span>
                        <Link
                          href={`/article/${item.id}`}
                          className="saved-item-title"
                          onClick={() => setDrawerOpen(false)}
                        >
                          {item.title}
                        </Link>
                      </div>
                      <button
                        type="button"
                        className="search-close-btn"
                        aria-label="إزالة من المحفوظات"
                        onClick={() => removeSave(item.id)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  ))
                )
              ) : historyItems.length === 0 ? (
                <div className="empty-state-box" style={{ padding: "40px 18px" }}>
                  <Clock
                    size={32}
                    color="var(--text-light)"
                    style={{ margin: "0 auto 12px" }}
                    aria-hidden="true"
                  />
                  <h3>لم تقرأ أي خبر بعد</h3>
                  <p>
                    عند فتح أي خبر بالقارئ السريع أو الموجز سيظهر هنا للعودة إليه
                    بسهولة.
                  </p>
                </div>
              ) : (
                historyItems.map((item) => (
                  <div key={`${item.id}-${item.read_at}`} className="saved-item-card history-card">
                    <Link
                      href={`/article/${item.id}`}
                      className="saved-item-thumb"
                      onClick={() => setDrawerOpen(false)}
                    >
                      <NewsImage src={item.image_url} alt={item.title} />
                    </Link>
                    <div style={{ minWidth: 0 }}>
                      <span className="drawer-item-kicker">
                        {item.category_name} · {formatArabicDate(item.published_at)}
                      </span>
                      <Link
                        href={`/article/${item.id}`}
                        className="saved-item-title"
                        onClick={() => setDrawerOpen(false)}
                      >
                        {item.title}
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            {activeTab === "saved" && items.length > 0 && (
              <div className="drawer-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: "100%" }}
                  onClick={clearAll}
                >
                  مسح جميع المحفوظات
                </button>
              </div>
            )}

            {activeTab === "history" && historyItems.length > 0 && (
              <div className="drawer-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: "100%" }}
                  onClick={clearHistory}
                >
                  مسح سجل القراءة
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarksContext);
  if (!ctx) {
    throw new Error("useBookmarks must be used inside BookmarksProvider");
  }
  return ctx;
}
