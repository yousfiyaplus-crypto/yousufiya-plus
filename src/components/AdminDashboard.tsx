"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  LogOut,
  Pencil,
  Plus,
  Radio,
  Settings as SettingsIcon,
  Trash2,
  Upload,
} from "lucide-react";
import type { Article, BreakingItem, Category } from "@/lib/db";
import { formatArabicDate } from "@/lib/format";

interface AdminDashboardProps {
  initialAuthed: boolean;
  initialArticles: Article[];
  initialCategories: Category[];
  initialBreaking: BreakingItem[];
  initialSettings: Record<string, string>;
}

const PRESET_IMAGES = [
  { label: "طريق اليوسفية الرئيسي", url: "/images/news/yousufiya-road.jpg" },
  { label: "مؤتمر صحفي / العراق", url: "/images/news/iraq-press.jpg" },
  { label: "بساتين وإرواء اليوسفية", url: "/images/news/yousufiya-irrigation.jpg" },
  { label: "مدارس وتكنولوجيا", url: "/images/news/yousufiya-school.jpg" },
  { label: "الأسواق المحلية", url: "/images/news/local-market.jpg" },
  { label: "استوديو تقارير الفيديو", url: "/images/news/video-studio.jpg" },
];

export default function AdminDashboard({
  initialAuthed,
  initialArticles,
  initialCategories,
  initialBreaking,
  initialSettings,
}: AdminDashboardProps) {
  const [authed, setAuthed] = useState(initialAuthed);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [activeTab, setActiveTab] = useState<"articles" | "breaking" | "settings">("articles");

  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [breakingItems, setBreakingItems] = useState<BreakingItem[]>(initialBreaking);
  const [settings, setSettings] = useState<Record<string, string>>(initialSettings);
  const [statusMsg, setStatusMsg] = useState("");

  // Article form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [categorySlug, setCategorySlug] = useState(initialCategories[0]?.slug || "local");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/news/yousufiya-road.jpg");
  const [author, setAuthor] = useState("هيئة تحرير يوسفية بلس");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBreaking, setIsBreaking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Breaking news form
  const [newBreakingText, setNewBreakingText] = useState("");

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 4000);
  };

  const refreshData = async () => {
    const [artRes, brkRes, setRes] = await Promise.all([
      fetch("/api/articles"),
      fetch("/api/breaking?all=1"),
      fetch("/api/settings"),
    ]);
    if (artRes.ok) {
      const d = await artRes.json();
      setArticles(d.articles || []);
    }
    if (brkRes.ok) {
      const d = await brkRes.json();
      setBreakingItems(d.items || []);
    }
    if (setRes.ok) {
      const d = await setRes.json();
      setSettings(d.settings || {});
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      setLoginError(err.error || "فشل تسجيل الدخول");
      return;
    }
    setAuthed(true);
    await refreshData();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/session", { method: "POST" });
    setAuthed(false);
    setPassword("");
  };

  const resetArticleForm = () => {
    setEditingId(null);
    setTitle("");
    setSubtitle("");
    setCategorySlug(initialCategories[0]?.slug || "local");
    setSummary("");
    setContent("");
    setImageUrl("/images/news/yousufiya-road.jpg");
    setAuthor("هيئة تحرير يوسفية بلس");
    setFacebookUrl("");
    setVideoUrl("");
    setIsFeatured(false);
    setIsBreaking(false);
  };

  const startEditArticle = (a: Article) => {
    setEditingId(a.id);
    setTitle(a.title);
    setSubtitle(a.subtitle || "");
    setCategorySlug(a.category_slug);
    setSummary(a.summary);
    setContent(a.content);
    setImageUrl(a.image_url);
    setAuthor(a.author || "هيئة تحرير يوسفية بلس");
    setFacebookUrl(a.facebook_url || "");
    setVideoUrl(a.video_url || "");
    setIsFeatured(a.is_featured === 1);
    setIsBreaking(a.is_breaking === 1);
    setActiveTab("articles");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setImageUrl(data.url);
        notify("تم رفع الصورة بنجاح");
      } else {
        notify(data.error || "تعذر رفع الصورة");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        subtitle,
        category_slug: categorySlug,
        summary,
        content,
        image_url: imageUrl,
        author,
        facebook_url: facebookUrl,
        video_url: videoUrl,
        is_featured: isFeatured ? 1 : 0,
        is_breaking: isBreaking ? 1 : 0,
      };

      const url = editingId ? `/api/articles/${editingId}` : "/api/articles";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        notify(editingId ? "تم تحديث الخبر بنجاح" : "تم نشر الخبر بنجاح");
        resetArticleForm();
        await refreshData();
      } else {
        const err = await res.json();
        notify(err.error || "حدث خطأ أثناء الحفظ");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (id: number) => {
    const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("تم حذف الخبر");
      await refreshData();
    }
  };

  const handleAddBreaking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBreakingText.trim()) return;
    const res = await fetch("/api/breaking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: newBreakingText.trim() }),
    });
    if (res.ok) {
      setNewBreakingText("");
      notify("تمت إضافة الخبر العاجل");
      await refreshData();
    }
  };

  const handleToggleBreaking = async (id: number, current: number) => {
    const res = await fetch("/api/breaking", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_active: current ? 0 : 1 }),
    });
    if (res.ok) await refreshData();
  };

  const handleDeleteBreaking = async (id: number) => {
    const res = await fetch(`/api/breaking?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("تم حذف العاجل");
      await refreshData();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      notify("تم حفظ إعدادات الموقع وفيسبوك بنجاح");
      await refreshData();
    }
  };

  if (!authed) {
    return (
      <div className="admin-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <div className="admin-card" style={{ maxWidth: "420px", width: "100%" }}>
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <div className="brand-mark" style={{ margin: "0 auto 12px" }}>ي+</div>
            <h1 style={{ fontSize: "1.45rem", fontWeight: 900, color: "var(--ink)" }}>
              لوحة تحرير يوسفية بلس
            </h1>
            <p style={{ color: "var(--text-light)", fontSize: "0.9rem", marginTop: "4px" }}>
              سجل الدخول لإدارة الأخبار والشريط العاجل
            </p>
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="form-group">
              <label htmlFor="admin-username">اسم المستخدم</label>
              <input
                id="admin-username"
                className="form-control"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="admin-password">كلمة المرور</label>
              <input
                id="admin-password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                required
              />
            </div>

            {loginError && (
              <div style={{ color: "var(--crimson)", fontSize: "0.88rem", fontWeight: 700 }}>
                {loginError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" id="admin-login-btn">
              دخول للوحة التحكم
            </button>

            <Link
              href="/"
              style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--text-muted)", marginTop: "4px" }}
            >
              العودة إلى الموقع الإخباري
            </Link>
          </form>
        </div>
      </div>
    );
  }

  const totalViews = articles.reduce((acc, a) => acc + (a.views || 0), 0);
  const activeBreakingCount = breakingItems.filter((b) => b.is_active === 1).length;

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="container admin-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div className="brand-mark" style={{ width: "38px", height: "38px", fontSize: "1.1rem" }}>
              ي+
            </div>
            <div>
              <h1 style={{ fontSize: "1.2rem", fontWeight: 800 }}>
                لوحة تحكم يوسفية بلس
              </h1>
              <span style={{ fontSize: "0.8rem", color: "#cbd5e1" }}>
                إدارة غرفة الأخبار والمحتوى
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link href="/" className="utility-link" target="_blank">
              <ExternalLink size={14} />
              معاينة الموقع
            </Link>
            <button type="button" onClick={handleLogout} className="utility-link" style={{ border: "none", cursor: "pointer" }}>
              <LogOut size={14} />
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-grid">
        {statusMsg && (
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #10b981",
              color: "#065f46",
              padding: "12px 16px",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 700,
            }}
          >
            <CheckCircle2 size={18} />
            {statusMsg}
          </div>
        )}

        {/* Stats */}
        <div className="admin-stats">
          <div className="stat-box">
            <div className="stat-label">إجمالي الأخبار</div>
            <div className="stat-val">{articles.length}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">أخبار عاجلة نشطة</div>
            <div className="stat-val" style={{ color: "var(--crimson)" }}>
              {activeBreakingCount}
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-label">إجمالي المشاهدات</div>
            <div className="stat-val">{totalViews.toLocaleString("ar-IQ")}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">الأقسام</div>
            <div className="stat-val">{initialCategories.length}</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn ${activeTab === "articles" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("articles")}
            id="tab-articles"
          >
            <FileText size={16} />
            إدارة الأخبار ({articles.length})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "breaking" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("breaking")}
            id="tab-breaking"
          >
            <Radio size={16} />
            شريط الأخبار العاجلة ({activeBreakingCount})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "settings" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("settings")}
            id="tab-settings"
          >
            <SettingsIcon size={16} />
            إعدادات صفحة فيسبوك والموقع
          </button>
        </div>

        {/* Tab 1: Articles */}
        {activeTab === "articles" && (
          <>
            <div className="admin-card">
              <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--ink)", marginBottom: "16px" }}>
                {editingId ? "تعديل الخبر" : "نشر خبر جديد"}
              </h2>

              <form onSubmit={handleSaveArticle} className="form-grid">
                <div className="form-group full">
                  <label htmlFor="art-title">عنوان الخبر *</label>
                  <input
                    id="art-title"
                    className="form-control"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: افتتاح مشروع خدمي جديد في قضاء اليوسفية"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="art-subtitle">عنوان فرعي (اختياري)</label>
                  <input
                    id="art-subtitle"
                    className="form-control"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="تفصيل مختصر تحت العنوان"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="art-category">القسم *</label>
                  <select
                    id="art-category"
                    className="form-control"
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                  >
                    {initialCategories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full">
                  <label htmlFor="art-summary">ملخص الخبر (يظهر في البطاقة الرئيسية) *</label>
                  <textarea
                    id="art-summary"
                    className="form-control"
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="ملخص سريع من سطرين..."
                    required
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="art-content">نص الخبر الكامل *</label>
                  <textarea
                    id="art-content"
                    className="form-control"
                    rows={6}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="اكتب تفاصيل الخبر هنا... افصل بين الفقرات بسطر فارغ"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="art-image">رابط الصورة أو اختر/ارفع صورة</label>
                  <input
                    id="art-image"
                    className="form-control"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", marginTop: "6px", flexWrap: "wrap" }}>
                    <label className="btn btn-outline" style={{ padding: "6px 12px", fontSize: "0.82rem", cursor: "pointer" }}>
                      <Upload size={14} />
                      {uploading ? "جاري الرفع..." : "رفع صورة من جهازك"}
                      <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
                    </label>
                    <select
                      className="form-control"
                      style={{ padding: "6px 10px", fontSize: "0.82rem", flex: 1 }}
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setImageUrl(e.target.value);
                      }}
                    >
                      <option value="">أو اختر صورة جاهزة...</option>
                      {PRESET_IMAGES.map((img) => (
                        <option key={img.url} value={img.url}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="art-author">اسم المحرر / المصدر</label>
                  <input
                    id="art-author"
                    className="form-control"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="art-fb">رابط منشور فيسبوك (لتضمينه داخل الخبر)</label>
                  <input
                    id="art-fb"
                    className="form-control"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="https://www.facebook.com/..."
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="art-video">رابط فيديو (اختياري)</label>
                  <input
                    id="art-video"
                    className="form-control"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="رابط فيديو فيسبوك أو يوتيوب"
                  />
                </div>

                <div className="form-group full" style={{ flexDirection: "row", gap: "20px", flexWrap: "wrap" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                    />
                    تثبيت كخبر رئيسي (Hero)
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={isBreaking}
                      onChange={(e) => setIsBreaking(e.target.checked)}
                    />
                    إضافة إلى شريط الأخبار العاجلة
                  </label>
                </div>

                <div className="form-group full" style={{ flexDirection: "row", gap: "10px" }}>
                  <button type="submit" className="btn btn-primary" disabled={saving} id="save-article-btn">
                    <Plus size={16} />
                    {saving ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "نشر الخبر الآن"}
                  </button>
                  {editingId && (
                    <button type="button" className="btn btn-outline" onClick={resetArticleForm}>
                      إلغاء التعديل
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="admin-card" style={{ overflowX: "auto" }}>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--ink)", marginBottom: "14px" }}>
                الأخبار المنشورة
              </h2>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>العنوان</th>
                    <th>القسم</th>
                    <th>المشاهدات</th>
                    <th>تاريخ النشر</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 700, color: "var(--ink)", maxWidth: "360px" }}>
                        {a.title}
                        {a.is_featured === 1 && (
                          <span className="cat-badge" style={{ marginRight: "8px", marginBottom: 0 }}>
                            رئيسي
                          </span>
                        )}
                      </td>
                      <td>{a.category_name}</td>
                      <td>{a.views.toLocaleString("ar-IQ")}</td>
                      <td>{formatArabicDate(a.published_at)}</td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <Link
                            href={`/article/${a.id}`}
                            target="_blank"
                            className="btn btn-outline"
                            style={{ padding: "5px 10px", fontSize: "0.8rem" }}
                          >
                            عرض
                          </Link>
                          <button
                            type="button"
                            className="btn btn-navy"
                            style={{ padding: "5px 10px", fontSize: "0.8rem" }}
                            onClick={() => startEditArticle(a)}
                          >
                            <Pencil size={13} />
                            تعديل
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            style={{ padding: "5px 10px", fontSize: "0.8rem" }}
                            onClick={() => handleDeleteArticle(a.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Tab 2: Breaking News */}
        {activeTab === "breaking" && (
          <div className="admin-card">
            <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--ink)", marginBottom: "14px" }}>
              إدارة شريط الأخبار العاجلة
            </h2>

            <form
              onSubmit={handleAddBreaking}
              style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}
            >
              <input
                className="form-control"
                style={{ flex: 1, minWidth: "240px" }}
                value={newBreakingText}
                onChange={(e) => setNewBreakingText(e.target.value)}
                placeholder="اكتب نص الخبر العاجل..."
                required
              />
              <button type="submit" className="btn btn-primary">
                <Plus size={16} />
                إضافة للشريط
              </button>
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {breakingItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "12px 14px",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: item.is_active ? "var(--surface)" : "var(--surface-subtle)",
                    opacity: item.is_active ? 1 : 0.65,
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontWeight: 600, flex: 1 }}>{item.text}</span>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      className={`btn ${item.is_active ? "btn-outline" : "btn-navy"}`}
                      style={{ padding: "5px 12px", fontSize: "0.82rem" }}
                      onClick={() => handleToggleBreaking(item.id, item.is_active)}
                    >
                      {item.is_active ? "إيقاف" : "تفعيل"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: "5px 10px", fontSize: "0.82rem" }}
                      onClick={() => handleDeleteBreaking(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Settings & Facebook */}
        {activeTab === "settings" && (
          <div className="admin-card">
            <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--ink)", marginBottom: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
              <SettingsIcon size={20} color="#1877f2" />
              ربط صفحة فيسبوك وإعدادات الموقع
            </h2>

            <form onSubmit={handleSaveSettings} className="form-grid">
              <div className="form-group">
                <label htmlFor="set-fb-url">رابط صفحة فيسبوك الرسمية</label>
                <input
                  id="set-fb-url"
                  className="form-control"
                  value={settings.facebook_page_url || ""}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, facebook_page_url: e.target.value }))
                  }
                  placeholder="https://www.facebook.com/yourpage"
                />
              </div>

              <div className="form-group">
                <label htmlFor="set-fb-name">اسم الصفحة الظاهر</label>
                <input
                  id="set-fb-name"
                  className="form-control"
                  value={settings.facebook_page_name || ""}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, facebook_page_name: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="set-site-name">اسم الموقع</label>
                <input
                  id="set-site-name"
                  className="form-control"
                  value={settings.site_name || ""}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, site_name: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="set-site-tag">الشعار الوصفي</label>
                <input
                  id="set-site-tag"
                  className="form-control"
                  value={settings.site_tagline || ""}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, site_tagline: e.target.value }))
                  }
                />
              </div>

              <div className="form-group full">
                <button type="submit" className="btn btn-primary" style={{ width: "fit-content" }}>
                  حفظ الإعدادات
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
