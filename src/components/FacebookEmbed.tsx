import React from "react";
import { ExternalLink } from "lucide-react";

function FacebookIcon({ size = 18, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  );
}

interface FacebookEmbedProps {
  pageUrl: string;
  pageName: string;
  postUrl?: string;
}

export default function FacebookEmbed({
  pageUrl,
  pageName,
  postUrl,
}: FacebookEmbedProps) {
  const encodedPage = encodeURIComponent(pageUrl);
  const encodedPost = postUrl ? encodeURIComponent(postUrl) : "";

  return (
    <div className="sidebar-widget">
      <h3 className="widget-title">
        <FacebookIcon size={18} color="#1877f2" />
        {postUrl ? "منشور فيسبوك المرتبط" : "صفحتنا على فيسبوك"}
      </h3>

      {postUrl ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            style={{
              borderRadius: "8px",
              overflow: "hidden",
              border: "1px solid var(--border)",
              background: "#f8fafc",
            }}
          >
            <iframe
              src={`https://www.facebook.com/plugins/post.php?href=${encodedPost}&show_text=true&width=500`}
              width="100%"
              height="380"
              style={{ border: "none", overflow: "hidden" }}
              scrolling="no"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              title="تضمين منشور فيسبوك"
            />
          </div>
          <a
            href={postUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
            style={{ width: "100%", color: "#1877f2", borderColor: "#1877f2" }}
          >
            <ExternalLink size={15} />
            فتح المنشور الأصلي على فيسبوك
          </a>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="fb-card-box">
            <h4>{pageName}</h4>
            <p>
              تابع البث المباشر، التغطيات الميدانية، وآخر الأخبار العاجلة لحظة
              بلحظة عبر صفحتنا الرسمية على فيسبوك.
            </p>
            <a
              href={pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fb-cta-btn"
              id="sidebar-fb-cta"
            >
              <FacebookIcon size={18} color="#1877f2" />
              زيارة صفحة يوسفية بلس
            </a>
          </div>

          <div
            style={{
              borderRadius: "8px",
              overflow: "hidden",
              border: "1px solid var(--border)",
              background: "#f8fafc",
            }}
          >
            <iframe
              src={`https://www.facebook.com/plugins/page.php?href=${encodedPage}&tabs=timeline&width=300&height=320&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=true`}
              width="100%"
              height="320"
              style={{ border: "none", overflow: "hidden" }}
              scrolling="no"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              title="تضمين صفحة فيسبوك يوسفية بلس"
            />
          </div>
        </div>
      )}
    </div>
  );
}
