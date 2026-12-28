import { NextResponse } from "next/server";
import { createArticle, getArticles } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

function makeSlug(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${ascii || "news"}-${Date.now().toString(36)}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || undefined;
  const search = searchParams.get("search") || undefined;
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? Number(limitParam) : undefined;

  const articles = await getArticles({ category, search, limit });
  return NextResponse.json({ articles });
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      title,
      subtitle = "",
      category_slug,
      summary,
      content,
      image_url = "/images/news/yousufiya-road.jpg",
      author = "هيئة تحرير يوسفية بلس",
      is_featured = 0,
      is_breaking = 0,
      facebook_url = "",
      video_url = "",
    } = body;

    if (!title || !category_slug || !summary || !content) {
      return NextResponse.json(
        { error: "يرجى ملء الحقول المطلوبة: العنوان، القسم، الملخص، والمحتوى" },
        { status: 400 }
      );
    }

    const newId = await createArticle({
      title,
      subtitle,
      slug: makeSlug(title),
      category_slug,
      summary,
      content,
      image_url,
      author,
      is_featured: is_featured ? 1 : 0,
      is_breaking: is_breaking ? 1 : 0,
      facebook_url,
      video_url,
      published_at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, id: newId }, { status: 201 });
  } catch (err) {
    console.error("Create article error:", err);
    return NextResponse.json({ error: "تعذر حفظ الخبر" }, { status: 500 });
  }
}
