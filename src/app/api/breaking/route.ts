import { NextResponse } from "next/server";
import {
  addBreakingNews,
  deleteBreakingNews,
  getBreakingNews,
  toggleBreakingNews,
} from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const all = searchParams.get("all") === "1";
  const items = await getBreakingNews(!all);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { text, article_id = null } = await request.json();
    if (!text || !text.trim()) {
      return NextResponse.json({ error: "نص الخبر العاجل مطلوب" }, { status: 400 });
    }
    const id = await addBreakingNews(text.trim(), article_id);
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر إضافة الخبر العاجل" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { id, is_active } = await request.json();
    await toggleBreakingNews(Number(id), is_active ? 1 : 0);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث الحالة" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "معرف غير صالح" }, { status: 400 });
  }
  await deleteBreakingNews(id);
  return NextResponse.json({ ok: true });
}
