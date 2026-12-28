import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";
import { isAdminAuthenticated } from "@/lib/auth";

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "لم يتم إرفاق ملف" }, { status: 400 });
    }

    const ext = path.extname(file.name) || ".jpg";
    const safeName = `upload-${Date.now()}${ext.replace(/[^a-zA-Z0-9.]/g, "")}`;

    // 1. Vercel Blob (when configured on Vercel free tier)
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`yousufiya/${safeName}`, file, {
        access: "public",
      });
      return NextResponse.json({ ok: true, url: blob.url });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 2. Serverless fallback (when on Vercel without Blob token yet)
    if (process.env.VERCEL === "1") {
      if (buffer.byteLength > 2 * 1024 * 1024) {
        return NextResponse.json(
          { error: "حجم الصورة كبير جداً (الحد الأقصى 2MB بدون تفعيل Vercel Blob)" },
          { status: 400 }
        );
      }
      const mime = file.type || "image/jpeg";
      const dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;
      return NextResponse.json({ ok: true, url: dataUrl });
    }

    // 3. Local disk in development / VPS
    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, safeName);
    fs.writeFileSync(filePath, buffer);

    return NextResponse.json({ ok: true, url: `/images/uploads/${safeName}` });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "تعذر رفع الصورة" }, { status: 500 });
  }
}
