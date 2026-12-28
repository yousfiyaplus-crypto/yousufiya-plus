import React from "react";
import Link from "next/link";
import type { Category } from "@/lib/db";

export default function Footer({
  categories,
  facebookUrl,
}: {
  categories: Category[];
  facebookUrl: string;
}) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h3>يوسفية بلس | Yousufiya Plus</h3>
            <p style={{ fontSize: "0.92rem", lineHeight: 1.8, color: "#cbd5e1" }}>
              منصة إخبارية رقمية مستقلة تعنى بنقل أخبار قضاء اليوسفية وحزام بغداد
              والشأن العراقي والعربي بمصداقية ومهنية عالية، امتداداً لصفحتنا
              الإخبارية على فيسبوك.
            </p>
          </div>

          <div>
            <h3>أقسام الموقع</h3>
            <div className="footer-links">
              <Link href="/">الرئيسية</Link>
              {categories.map((cat) => (
                <Link key={cat.slug} href={`/category/${cat.slug}`}>
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3>روابط سريعة</h3>
            <div className="footer-links">
              <a href={facebookUrl} target="_blank" rel="noopener noreferrer">
                صفحة يوسفية بلس على فيسبوك
              </a>
              <Link href="/search">البحث في الأرشيف</Link>
              <Link href="/admin">لوحة تحرير الأخبار (الإدارة)</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} يوسفية بلس. جميع الحقوق محفوظة.</span>
          <span>صُمم لخدمة أهالي اليوسفية والعراق</span>
        </div>
      </div>
    </footer>
  );
}
