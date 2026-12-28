import React from "react";
import type { Metadata } from "next";
import AdminDashboard from "@/components/AdminDashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getArticles,
  getBreakingNews,
  getCategories,
  getSettings,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة التحكم | يوسفية بلس",
  description: "لوحة إدارة الأخبار والمحتوى لمنصة يوسفية بلس",
};

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  const categories = await getCategories();
  const [articles, breaking, settings] = authed
    ? await Promise.all([getArticles(), getBreakingNews(false), getSettings()])
    : [[], [], {}];

  return (
    <AdminDashboard
      initialAuthed={authed}
      initialArticles={articles}
      initialCategories={categories}
      initialBreaking={breaking}
      initialSettings={settings}
    />
  );
}
