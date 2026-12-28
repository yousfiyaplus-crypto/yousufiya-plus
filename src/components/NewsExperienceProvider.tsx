"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from "lucide-react";
import type { Article } from "@/lib/db";
import {
  estimateReadingTime,
  formatArabicDate,
  formatArabicNumber,
} from "@/lib/format";
import { useBookmarks } from "@/components/BookmarksProvider";
import ArticleReactions from "@/components/ArticleReactions";
import NewsImage from "@/components/NewsImage";

export interface AudioTrack {
  id: number;
  title: string;
  text: string;
  categoryName: string;
  imageUrl?: string;
}

export interface HistoryItem {
  id: number;
  title: string;
  image_url: string;
  category_name: string;
  published_at: string;
  read_at: number;
}

interface ToastMessage {
  id: number;
  text: string;
}

interface NewsExperienceContextValue {
  // Toast feedback
  showToast: (text: string) => void;

  // Reading history
  history: HistoryItem[];
  recordRead: (item: Omit<HistoryItem, "read_at">) => void;
  clearHistory: () => void;

  // Followed topics personalization
  followedTopics: string[];
  toggleTopic: (slug: string, name?: string) => void;
  isFollowingTopic: (slug: string) => boolean;

  // Full Article Slide-Over Reader
  readerArticle: Article | null;
  readerList: Article[];
  openReader: (article: Article, list?: Article[]) => void;
  closeReader: () => void;

  // Persistent Audio Brief Queue Player
  audioQueue: AudioTrack[];
  audioIndex: number;
  audioPlaying: boolean;
  audioRate: number;
  audioSupported: boolean;
  playTrack: (track: AudioTrack, queue?: AudioTrack[]) => void;
  toggleAudioPlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  cycleAudioRate: () => void;
  stopAudio: () => void;
}

const HISTORY_KEY = "yp_reading_history_v1";
const TOPICS_KEY = "yp_followed_topics_v1";
const RATES = [1, 1.25, 1.5];

const NewsExperienceContext = createContext<NewsExperienceContextValue | null>(
  null
);

export function NewsExperienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSaved, toggleSave } = useBookmarks();

  // Toast state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimerMap = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  // Reading history & followed topics
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [followedTopics, setFollowedTopics] = useState<string[]>([]);

  // Slide-over Reader
  const [readerArticle, setReaderArticle] = useState<Article | null>(null);
  const [readerList, setReaderList] = useState<Article[]>([]);
  const [readerFontSize, setReaderFontSize] = useState(1.04);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const readerBodyRef = useRef<HTMLDivElement>(null);

  // Audio player
  const [audioQueue, setAudioQueue] = useState<AudioTrack[]>([]);
  const [audioIndex, setAudioIndex] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioRate, setAudioRate] = useState(1);
  const [audioSupported, setAudioSupported] = useState(true);
  const audioSessionRef = useRef(0);

  // Hydrate persisted client preferences cleanly
  useEffect(() => {
    const id = setTimeout(() => {
      setAudioSupported(
        typeof window !== "undefined" && "speechSynthesis" in window
      );
      try {
        const rawHistory = localStorage.getItem(HISTORY_KEY);
        if (rawHistory) {
          const parsed = JSON.parse(rawHistory);
          if (Array.isArray(parsed)) setHistory(parsed.slice(0, 20));
        }
      } catch {
        // ignore
      }
      try {
        const rawTopics = localStorage.getItem(TOPICS_KEY);
        if (rawTopics) {
          const parsed = JSON.parse(rawTopics);
          if (Array.isArray(parsed)) setFollowedTopics(parsed);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Clean up speech + toast timers on unmount
  useEffect(() => {
    const timers = toastTimerMap.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const showToast = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimerMap.current.delete(id);
    }, 2600);
    toastTimerMap.current.set(id, timer);
  }, []);

  const recordRead = useCallback((item: Omit<HistoryItem, "read_at">) => {
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.id !== item.id);
      const next = [{ ...item, read_at: Date.now() }, ...filtered].slice(0, 20);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
    showToast("تم مسح سجل القراءة");
  }, [showToast]);

  const toggleTopic = useCallback(
    (slug: string, name?: string) => {
      setFollowedTopics((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
        try {
          localStorage.setItem(TOPICS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        if (name) {
          showToast(
            exists
              ? `تم إلغاء متابعة «${name}»`
              : `تمت إضافة «${name}» إلى اهتماماتك`
          );
        }
        return next;
      });
    },
    [showToast]
  );

  const isFollowingTopic = useCallback(
    (slug: string) => followedTopics.includes(slug),
    [followedTopics]
  );

  // Audio playback core
  const speakIndex = useCallback(
    (queue: AudioTrack[], index: number, rate: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        showToast("المتصفح الحالي لا يدعم القراءة الصوتية");
        return;
      }

      const synth = window.speechSynthesis;
      audioSessionRef.current += 1;
      const mySession = audioSessionRef.current;

      const run = (idx: number) => {
        const track = queue[idx];
        if (!track) {
          setAudioPlaying(false);
          return;
        }

        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(track.text);
        const voices = synth.getVoices();
        const arabicVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith("ar")
        );
        if (arabicVoice) utterance.voice = arabicVoice;
        utterance.lang = "ar-SA";
        utterance.rate = rate;

        utterance.onend = () => {
          if (audioSessionRef.current !== mySession) return;
          if (idx + 1 < queue.length) {
            run(idx + 1);
          } else {
            setAudioPlaying(false);
          }
        };
        utterance.onerror = () => {
          if (audioSessionRef.current !== mySession) return;
          setAudioPlaying(false);
        };

        setAudioQueue(queue);
        setAudioIndex(idx);
        setAudioPlaying(true);
        synth.speak(utterance);
      };

      run(index);
    },
    [showToast]
  );

  const playTrack = useCallback(
    (track: AudioTrack, queue?: AudioTrack[]) => {
      const list = queue && queue.length > 0 ? queue : [track];
      const idx = Math.max(
        0,
        list.findIndex((t) => t.id === track.id)
      );
      speakIndex(list, idx, audioRate);
      showToast("جاري تشغيل النشرة الصوتية");
    },
    [audioRate, showToast, speakIndex]
  );

  const toggleAudioPlay = useCallback(() => {
    if (audioQueue.length === 0) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (audioPlaying) {
      audioSessionRef.current += 1;
      window.speechSynthesis.cancel();
      setAudioPlaying(false);
    } else {
      speakIndex(audioQueue, audioIndex, audioRate);
    }
  }, [audioIndex, audioPlaying, audioQueue, audioRate, speakIndex]);

  const nextTrack = useCallback(() => {
    if (audioQueue.length <= 1) return;
    const nextIdx = (audioIndex + 1) % audioQueue.length;
    speakIndex(audioQueue, nextIdx, audioRate);
  }, [audioIndex, audioQueue, audioRate, speakIndex]);

  const prevTrack = useCallback(() => {
    if (audioQueue.length <= 1) return;
    const prevIdx = (audioIndex - 1 + audioQueue.length) % audioQueue.length;
    speakIndex(audioQueue, prevIdx, audioRate);
  }, [audioIndex, audioQueue, audioRate, speakIndex]);

  const cycleAudioRate = useCallback(() => {
    const curIdx = RATES.indexOf(audioRate);
    const nextRate = RATES[(curIdx + 1) % RATES.length];
    setAudioRate(nextRate);
    showToast(`سرعة التشغيل: ${nextRate}×`);
    if (audioPlaying && audioQueue.length > 0) {
      speakIndex(audioQueue, audioIndex, nextRate);
    }
  }, [audioIndex, audioPlaying, audioQueue, audioRate, showToast, speakIndex]);

  const stopAudio = useCallback(() => {
    audioSessionRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioPlaying(false);
    setAudioQueue([]);
    setAudioIndex(0);
  }, []);

  // Reader modal actions
  const openReader = useCallback(
    (article: Article, list?: Article[]) => {
      setReaderArticle(article);
      if (list && list.length > 0) {
        setReaderList(list);
      } else {
        setReaderList((prev) =>
          prev.some((a) => a.id === article.id) ? prev : [article, ...prev]
        );
      }
      recordRead({
        id: article.id,
        title: article.title,
        image_url: article.image_url,
        category_name: article.category_name || "أخبار",
        published_at: article.published_at,
      });
      setTimeout(() => {
        if (readerBodyRef.current) readerBodyRef.current.scrollTop = 0;
      }, 10);
    },
    [recordRead]
  );

  const closeReader = useCallback(() => {
    setReaderArticle(null);
  }, []);

  const readerIdx = useMemo(() => {
    if (!readerArticle) return -1;
    return readerList.findIndex((a) => a.id === readerArticle.id);
  }, [readerArticle, readerList]);

  const goReaderPrev = useCallback(() => {
    if (readerList.length <= 1 || readerIdx === -1) return;
    const prev = readerList[(readerIdx - 1 + readerList.length) % readerList.length];
    openReader(prev, readerList);
  }, [openReader, readerIdx, readerList]);

  const goReaderNext = useCallback(() => {
    if (readerList.length <= 1 || readerIdx === -1) return;
    const next = readerList[(readerIdx + 1) % readerList.length];
    openReader(next, readerList);
  }, [openReader, readerIdx, readerList]);

  // Keyboard shortcuts for reader
  useEffect(() => {
    if (!readerArticle) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeReader();
      if (e.key === "ArrowLeft") goReaderNext();
      if (e.key === "ArrowRight") goReaderPrev();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [closeReader, goReaderNext, goReaderPrev, readerArticle]);

  const handleCopyArticleLink = async (articleId: number) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/article/${articleId}`
        : `/article/${articleId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(articleId);
      showToast("تم نسخ رابط الخبر");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast("تعذر نسخ الرابط");
    }
  };

  const currentTrack = audioQueue[audioIndex] || null;
  const readerParagraphs = readerArticle
    ? (readerArticle.content || "")
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const readerSaved = readerArticle ? isSaved(readerArticle.id) : false;

  const value = useMemo<NewsExperienceContextValue>(
    () => ({
      showToast,
      history,
      recordRead,
      clearHistory,
      followedTopics,
      toggleTopic,
      isFollowingTopic,
      readerArticle,
      readerList,
      openReader,
      closeReader,
      audioQueue,
      audioIndex,
      audioPlaying,
      audioRate,
      audioSupported,
      playTrack,
      toggleAudioPlay,
      nextTrack,
      prevTrack,
      cycleAudioRate,
      stopAudio,
    }),
    [
      audioIndex,
      audioPlaying,
      audioQueue,
      audioRate,
      audioSupported,
      clearHistory,
      closeReader,
      cycleAudioRate,
      followedTopics,
      history,
      isFollowingTopic,
      nextTrack,
      openReader,
      playTrack,
      prevTrack,
      readerArticle,
      readerList,
      recordRead,
      showToast,
      stopAudio,
      toggleAudioPlay,
      toggleTopic,
    ]
  );

  return (
    <NewsExperienceContext.Provider value={value}>
      {children}

      {/* Full Slide-Over Interactive Article Reader */}
      {readerArticle && (
        <div
          className="reader-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`قارئ الأخبار: ${readerArticle.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeReader();
          }}
        >
          <div className="reader-drawer-panel">
            <div className="reader-drawer-topbar">
              <div className="reader-drawer-nav">
                <button
                  type="button"
                  className="search-close-btn"
                  onClick={closeReader}
                  aria-label="إغلاق القارئ"
                >
                  <X size={18} aria-hidden="true" />
                </button>
                <span className="kicker-text reader-drawer-kicker">
                  {readerArticle.category_name || "أخبار"}
                </span>
                {readerList.length > 1 && readerIdx !== -1 && (
                  <span className="reader-drawer-counter tabular-nums">
                    {readerIdx + 1} / {readerList.length}
                  </span>
                )}
              </div>

              <div className="reader-drawer-actions">
                <button
                  type="button"
                  className="reader-tool-btn"
                  onClick={() =>
                    setReaderFontSize((s) =>
                      Math.max(0.92, Number((s - 0.08).toFixed(2)))
                    )
                  }
                  aria-label="تصغير الخط"
                >
                  أ-
                </button>
                <button
                  type="button"
                  className="reader-tool-btn"
                  onClick={() =>
                    setReaderFontSize((s) =>
                      Math.min(1.36, Number((s + 0.08).toFixed(2)))
                    )
                  }
                  aria-label="تكبير الخط"
                >
                  أ+
                </button>
                <button
                  type="button"
                  className={`reader-tool-btn ${readerSaved ? "active" : ""}`}
                  onClick={() => {
                    toggleSave({
                      id: readerArticle.id,
                      title: readerArticle.title,
                      image_url: readerArticle.image_url,
                      category_name: readerArticle.category_name || "أخبار",
                      published_at: readerArticle.published_at,
                    });
                    showToast(
                      readerSaved
                        ? "تمت الإزالة من المحفوظات"
                        : "تم حفظ الخبر للمطالعة لاحقاً"
                    );
                  }}
                  aria-label={readerSaved ? "إزالة من المحفوظات" : "حفظ الخبر"}
                >
                  <Bookmark
                    size={14}
                    fill={readerSaved ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  className="reader-tool-btn"
                  onClick={() => handleCopyArticleLink(readerArticle.id)}
                  aria-label="نسخ رابط الخبر"
                >
                  {copiedId === readerArticle.id ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="reader-drawer-scroll" ref={readerBodyRef}>
              <div className="reader-drawer-cover">
                <NewsImage
                  src={readerArticle.image_url}
                  alt={readerArticle.title}
                  loading="eager"
                />
              </div>

              <div className="reader-drawer-content">
                <h2>{readerArticle.title}</h2>
                {readerArticle.subtitle && (
                  <p className="reader-drawer-subtitle">
                    {readerArticle.subtitle}
                  </p>
                )}

                <div className="meta-row reader-drawer-meta">
                  <span>{readerArticle.author || "هيئة تحرير يوسفية بلس"}</span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>{formatArabicDate(readerArticle.published_at)}</span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>
                    {estimateReadingTime(
                      readerArticle.content || readerArticle.summary
                    )}{" "}
                    د قراءة
                  </span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>{formatArabicNumber(readerArticle.views)} مشاهدة</span>
                </div>

                <div className="reader-drawer-audio-strip">
                  <button
                    type="button"
                    className="btn btn-primary reader-listen-cta"
                    onClick={() =>
                      playTrack(
                        {
                          id: readerArticle.id,
                          title: readerArticle.title,
                          text: `${readerArticle.title}. ${readerArticle.summary}. ${readerParagraphs.join(" ")}`,
                          categoryName: readerArticle.category_name || "أخبار",
                          imageUrl: readerArticle.image_url,
                        },
                        readerList.map((a) => ({
                          id: a.id,
                          title: a.title,
                          text: `${a.title}. ${a.summary}.`,
                          categoryName: a.category_name || "أخبار",
                          imageUrl: a.image_url,
                        }))
                      )
                    }
                  >
                    <Headphones size={16} aria-hidden="true" />
                    استمع للخبر في النشرة الصوتية
                  </button>

                  <Link
                    href={`/article/${readerArticle.id}`}
                    className="btn btn-outline"
                    onClick={closeReader}
                  >
                    فتح الصفحة الكاملة
                    <ArrowLeft size={15} aria-hidden="true" />
                  </Link>
                </div>

                <div
                  className="article-body reader-drawer-prose"
                  style={{ fontSize: `${readerFontSize}rem` }}
                >
                  <p className="article-body-lead">{readerArticle.summary}</p>
                  {readerParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                <ArticleReactions
                  articleId={readerArticle.id}
                  baseViews={readerArticle.views}
                />
              </div>
            </div>

            {readerList.length > 1 && (
              <div className="reader-drawer-footer">
                <button
                  type="button"
                  className="btn btn-outline reader-nav-btn"
                  onClick={goReaderPrev}
                >
                  <ChevronRight size={16} aria-hidden="true" />
                  السابق
                </button>
                <span className="reader-footer-hint">
                  استخدم أسهم لوحة المفاتيح للتنقل
                </span>
                <button
                  type="button"
                  className="btn btn-outline reader-nav-btn"
                  onClick={goReaderNext}
                >
                  التالي
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persistent Bottom Audio Brief Player (shown only when active) */}
      {currentTrack && (
        <div
          className="audio-dock"
          role="region"
          aria-label="مشغل النشرة الصوتية"
        >
          <div className="audio-dock-inner">
            <div className="audio-dock-info">
              <div className={`audio-dock-icon ${audioPlaying ? "playing" : ""}`}>
                <Volume2 size={18} aria-hidden="true" />
              </div>
              <div className="audio-dock-text">
                <span className="audio-dock-label">
                  النشرة الصوتية · {currentTrack.categoryName}
                  {audioQueue.length > 1
                    ? ` · ${audioIndex + 1}/${audioQueue.length}`
                    : ""}
                </span>
                <Link
                  href={`/article/${currentTrack.id}`}
                  className="audio-dock-title"
                >
                  {currentTrack.title}
                </Link>
              </div>
            </div>

            <div className="audio-dock-controls">
              {audioQueue.length > 1 && (
                <button
                  type="button"
                  className="audio-dock-btn"
                  onClick={prevTrack}
                  aria-label="الخبر السابق"
                >
                  <SkipForward size={16} aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                className="audio-dock-btn primary"
                onClick={toggleAudioPlay}
                aria-label={audioPlaying ? "إيقاف مؤقت" : "تشغيل"}
              >
                {audioPlaying ? (
                  <Pause size={16} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                )}
              </button>

              {audioQueue.length > 1 && (
                <button
                  type="button"
                  className="audio-dock-btn"
                  onClick={nextTrack}
                  aria-label="الخبر التالي"
                >
                  <SkipBack size={16} aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                className="audio-dock-rate"
                onClick={cycleAudioRate}
                aria-label="تغيير سرعة التشغيل"
              >
                {audioRate}×
              </button>

              <button
                type="button"
                className="audio-dock-btn"
                onClick={stopAudio}
                aria-label="إغلاق المشغل"
              >
                <Square size={13} fill="currentColor" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Stack */}
      {toasts.length > 0 && (
        <div
          className="toast-stack"
          aria-live="polite"
          aria-atomic="true"
        >
          {toasts.map((t) => (
            <div key={t.id} className="toast-item">
              {t.text}
            </div>
          ))}
        </div>
      )}
    </NewsExperienceContext.Provider>
  );
}

export function useNewsExperience() {
  const ctx = useContext(NewsExperienceContext);
  if (!ctx) {
    throw new Error(
      "useNewsExperience must be used inside NewsExperienceProvider"
    );
  }
  return ctx;
}
