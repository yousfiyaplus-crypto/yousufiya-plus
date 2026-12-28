import { NextResponse } from "next/server";
import { deleteArticle, getArticleById, updateArticle } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const article = await getArticleById(Number(id));
  if (!article) {
    return NextResponse.json({ error: "الخبر غير موجود" }, { status: 404 });
  }
  return NextResponse.json({ article });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  const articleId = Number(id);
  const existing = await getArticleById(articleId);
  if (!existing) {
    return NextResponse.json({ error: "الخبر غير موجود" }, { status: 404 });
  }

  try {
    const body = await request.json();
    await updateArticle(articleId, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update article error:", err);
    return NextResponse.json({ error: "تعذر تحديث الخبر" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  await deleteArticle(Number(id));
  return NextResponse.json({ ok: true });
}
