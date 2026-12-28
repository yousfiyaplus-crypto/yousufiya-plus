import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface Article {
  id: number;
  title: string;
  subtitle: string;
  slug: string;
  category_slug: string;
  category_name?: string;
  summary: string;
  content: string;
  image_url: string;
  author: string;
  is_featured: number;
  is_breaking: number;
  facebook_url: string;
  video_url: string;
  views: number;
  published_at: string;
  created_at: string;
}

export interface BreakingItem {
  id: number;
  text: string;
  article_id: number | null;
  is_active: number;
  created_at: string;
}

const POSTGRES_CONN = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const USE_POSTGRES = Boolean(POSTGRES_CONN);

const DATA_DIR =
  process.env.VERCEL === "1" ? "/tmp" : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "yousufiya.db");

let sqliteInstance: DatabaseSyncType | null = null;
let sqliteUnavailable = false;
let pgInitialized = false;

function toPlain<T>(data: T): T {
  if (Array.isArray(data)) {
    return data.map((item) => ({ ...item })) as unknown as T;
  }
  if (data && typeof data === "object") {
    return { ...data };
  }
  return data;
}

function getSeedCategories() {
  return [
    ["local", "أخبار محلية", "أخبار قضاء اليوسفية والمناطق المجاورة والخدمات المحلية", 1],
    ["iraq-world", "العراق والعالم", "أبرز المستجدات الوطنية في بغداد والمحافظات والأخبار الدولية", 2],
    ["economy", "اقتصاد وخدمات", "أسعار السوق، الزراعة، المشاريع الخدمية وفرص العمل", 3],
    ["reports", "تقارير مصورة", "تغطيات ميدانية وتقارير مصورة من قلب الحدث", 4],
    ["video", "فيديو", "لقاءات، تقارير مرئية ومقتطفات من بث يوسفية بلس", 5],
  ] as const;
}

function getSeedArticles() {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  return [
    {
      title: "افتتاح وتأهيل المدخل الرئيسي لقضاء اليوسفية ضمن حزمة مشاريع البنى التحتية",
      subtitle: "خطة متكاملة لتطوير الشوارع الحيوية وتحسين الانسيابية المرورية",
      slug: "yousufiya-main-road-opening",
      category_slug: "local",
      summary:
        "أعلنت الدوائر الخدمية في قضاء اليوسفية إنجاز المرحلة الأولى من مشروع تأهيل وإكساء المدخل الرئيسي للقضاء وتوسعة الفلكة المركزية، وسط ارتياح واسع من الأهالي والسائقين.",
      content: `شهد قضاء اليوسفية صباح اليوم افتتاح المرحلة الأولى من مشروع تطوير وتأهيل الشارع الرئيسي ومدخل القضاء، بعد استكمال أعمال الإكساء والتخطيط المروري ونصب أعمدة الإنارة الحديثة.\n\nوأكد القائمون على المشروع أن الأعمال شملت إعادة تأهيل شبكات تصريف مياه الأمطار وتوسعة المسارات الجانبية لتخفيف الزخم المروري خلال ساعات الذروة، فضلاً عن تشجير الجزرة الوسطية بزراعة أشجار النخيل والشتلات الدائمة.\n\nمن جانبهم، عبّر عدد من أهالي اليوسفية عن ارتياحهم لإنجاز هذا المقطع الحيوي، مطالبين بمواصلة وتيرة العمل لاستكمال بقية الطرق الفرعية والمناطق الزراعية المرتبطة بمركز القضاء.`,
      image_url: "/images/news/yousufiya-road.jpg",
      author: "مراسل يوسفية بلس",
      is_featured: 1,
      is_breaking: 1,
      facebook_url: "https://www.facebook.com/yousufiyaplus",
      video_url: "",
      views: 1840,
      published_at: hoursAgo(1),
    },
    {
      title: "خطة إروائية جديدة لدعم مزارعي اليوسفية وحزام بغداد الجنوبي استعداداً للموسم الزراعي",
      subtitle: "تنظيف الجداول وتنظيم الحصص المائية لضمان وصول المياه للأراضي البعيدة",
      slug: "yousufiya-irrigation-plan-2026",
      category_slug: "local",
      summary:
        "باشرت الملاكات الهندسية والفنية في الموارد المائية تنفيذ حملة موسعة لتطهير القنوات الإروائية المغذية لبساتين النخيل والمزارع في اليوسفية، لضمان عدالة التوزيع المائي.",
      content: `انطلقت في قضاء اليوسفية والمناطق الزراعية المجاورة حملة فنية لتأهيل وتنظيف الجداول والمبازل الرئيسية، ضمن استعدادات الموسم الزراعي الجديد.\n\nوأوضح مسؤولو الشعبة الزراعية أن الخطة تركز على إزالة الترسبات والعوائق من القنوات الإروائية وتنظيم بوابات التوزيع بالتنسيق مع الجمعيات الفلاحية، بما يضمن وصول الحصص المائية إلى الأراضي في الذنائب.\n\nوتعد اليوسفية من أبرز المناطق الزراعية في حزام بغداد الجنوبي، حيث يعتمد المئات من الفلاحين على بساتين النخيل والمحاصيل الحقلية كمصدر دخل أساسي.`,
      image_url: "/images/news/yousufiya-irrigation.jpg",
      author: "قسم الأخبار المحلية",
      is_featured: 1,
      is_breaking: 0,
      facebook_url: "https://www.facebook.com/yousufiyaplus",
      video_url: "",
      views: 1290,
      published_at: hoursAgo(3),
    },
    {
      title: "مجلس الوزراء يناقش حزمة مشاريع خدمية واستثمارية لأطراف بغداد والمحافظات",
      subtitle: "أولوية لمشاريع الماء الصالح للشرب والمدارس والمراكز الصحية",
      slug: "baghdad-cabinet-infrastructure-projects",
      category_slug: "iraq-world",
      summary:
        "ناقش مجلس الوزراء في جلسته الاعتيادية آليات تسريع تنفيذ المشاريع الخدمية في الأقضية والنواحي، مع التأكيد على تذليل العقبات المالية والإدارية أمام الشركات المنفذة.",
      content: `ركزت الجلسة الأسبوعية لمجلس الوزراء في بغداد على متابعة نسب الإنجاز في مشاريع البنى التحتية والخدمات الأساسية ضمن أقضية ونواحي أطراف العاصمة والمحافظات.\n\nوتضمنت المقررات توجيه الوزارات المعنية بتكثيف الزيارات الميدانية لمتابعة مشاريع محطات المياه، وبناء المدارس الجديدة لفك الازدحام في الدوام الثنائي والثلاثي، وتأهيل المراكز الصحية الأولية.\n\nكما شدد البيان الحكومي على أهمية الشراكة مع القطاع الخاص في مشاريع الطاقة النظيفة وتطوير شبكات النقل بين المركز والأقضية.`,
      image_url: "/images/news/iraq-press.jpg",
      author: "المحرر السياسي",
      is_featured: 1,
      is_breaking: 1,
      facebook_url: "",
      video_url: "",
      views: 2150,
      published_at: hoursAgo(4),
    },
    {
      title: "إطلاق مبادرة «يوسفية رقمية» لتأهيل مختبرات الحاسوب وتدريب الطلبة",
      subtitle: "تجهيز المدارس بأجهزة حديثة وورش عمل في البرمجة والمهارات الرقمية",
      slug: "yousufiya-digital-schools-initiative",
      category_slug: "local",
      summary:
        "انطلقت مبادرة تعليمية مشتركة لتحديث مختبرات الحاسوب في عدد من مدارس قضاء اليوسفية وتنظيم دورات تدريبية للطلبة والكوادر التدريسية.",
      content: `شهدت عدة مدارس في قضاء اليوسفية انطلاق فعاليات مبادرة «يوسفية رقمية» الهادفة إلى تطوير المهارات التكنولوجية لدى الطلبة والشباب.\n\nوشملت المبادرة تجهيز المختبرات المدرسية بأجهزة حاسوب محمولة حديثة وربطها بشبكة تعليمية داخلية، إلى جانب تنظيم ورش تطبيقية في أساسيات البرمجة والأمن الرقمي.\n\nوأشاد إداريو المدارس وأولياء الأمور بهذه الخطوة التي تواكب التطور التعليمي وتمنح طلبة القضاء فرصاً متكافئة لاكتساب مهارات المستقبل.`,
      image_url: "/images/news/yousufiya-school.jpg",
      author: "هيئة تحرير يوسفية بلس",
      is_featured: 0,
      is_breaking: 0,
      facebook_url: "https://www.facebook.com/yousufiyaplus",
      video_url: "",
      views: 980,
      published_at: hoursAgo(6),
    },
    {
      title: "انتعاش الحركة التجارية في الأسواق المحلية مع استقرار أسعار السلع الأساسية",
      subtitle: "جولة ميدانية ترصد توفر المواد الغذائية والخضر بأسعار تنافسية",
      slug: "local-market-stability-report",
      category_slug: "economy",
      summary:
        "سجلت الأسواق الشعبية والمراكز التجارية في اليوسفية وبغداد إقبالاً ملحوظاً من المتبضعين خلال الأيام الأخيرة تزامناً مع وفرة الإنتاج الزراعي المحلي.",
      content: `أظهرت جولة ميدانية لفريق «يوسفية بلس» في الأسواق المحلية استقراراً واضحاً في أسعار المواد الغذائية الأساسية والخضر والفواكه الموسمية.\n\nوأشار عدد من أصحاب المحال التجارية إلى أن تدفق المحاصيل المحلية من مزارع حزام بغداد أسهم بشكل مباشر في خفض الأسعار وتحسن جودة المعروض.\n\nكما دعت الجهات الرقابية المواطنين إلى الإبلاغ عن أي حالات احتكار أو تلاعب بالأسعار، مؤكدة استمرار الجولات التفتيشية الصباحية والمسائية.`,
      image_url: "/images/news/local-market.jpg",
      author: "القسم الاقتصادي",
      is_featured: 0,
      is_breaking: 0,
      facebook_url: "",
      video_url: "",
      views: 845,
      published_at: hoursAgo(9),
    },
    {
      title: "تقرير مصور: بساتين النخيل في اليوسفية.. ثروة زراعية وإرث يواجه التحديات",
      subtitle: "عدسة يوسفية بلس توثق يوميات الفلاحين وجهود إحياء الأصناف النادرة",
      slug: "photo-report-yousufiya-palm-groves",
      category_slug: "reports",
      summary:
        "في جولة مصورة بين بساتين اليوسفية الخضراء، نرصد جهود المزارعين في الحفاظ على أشجار النخيل وتبني طرق الري الحديثة لمواجهة التغيرات المناخية.",
      content: `تحتفظ بساتين النخيل في قضاء اليوسفية بمكانة خاصة في الذاكرة المحلية والاقتصاد الزراعي للمنطقة، حيث تمتد المساحات الخضراء على ضفاف القنوات الإروائية.\n\nعدسة «يوسفية بلس» رافقت عدداً من أصحاب البساتين الذين تحدثوا عن اعتمادهم المتزايد على تقنيات الري بالتنقيط والطاقة الشمسية لتشغيل المضخات، مما وفر كميات كبيرة من المياه.\n\nويطمح الفلاحون إلى إنشاء مراكز تسويق وتعبئة حديثة للتمور داخل القضاء لدعم المنتج المحلي وتوفير فرص عمل للشباب.`,
      image_url: "/images/news/yousufiya-irrigation.jpg",
      author: "عدسة يوسفية بلس",
      is_featured: 0,
      is_breaking: 0,
      facebook_url: "https://www.facebook.com/yousufiyaplus",
      video_url: "",
      views: 1540,
      published_at: hoursAgo(14),
    },
    {
      title: "تغطية خاصة بالفيديو: أبرز ملفات الخدمات والمشاريع المنجزة في اليوسفية",
      subtitle: "ملخص مصور لأهم القضايا التي تابعها فريق يوسفية بلس مع المواطنين والمسؤولين",
      slug: "video-special-yousufiya-services",
      category_slug: "video",
      summary:
        "نستعرض في هذا التقرير المرئي أبرز المشاريع الخدمية التي دخلت حيز التنفيذ في قضاء اليوسفية، إلى جانب رصد ميداني لمطالب الأهالي في الأحياء السكنية.",
      content: `في حلقة جديدة من تقارير «يوسفية بلس» المرئية، نسلط الضوء على واقع الخدمات في مركز القضاء والقرى المحيطة به.\n\nيتضمن التقرير مقابلات ميدانية مع المواطنين حول مشاريع تبليط الشوارع وتحسين شبكات الكهرباء، بالإضافة إلى متابعة الوعود الرسمية الخاصة بالبنى التحتية.\n\nيمكنكم متابعة البث الكامل والمشاركة بآرائكم عبر صفحتنا الرسمية على فيسبوك أو من خلال التعليقات والمشاركات.`,
      image_url: "/images/news/video-studio.jpg",
      author: "وحدة الإنتاج المرئي",
      is_featured: 0,
      is_breaking: 0,
      facebook_url: "https://www.facebook.com/yousufiyaplus",
      video_url: "https://www.facebook.com/yousufiyaplus",
      views: 2410,
      published_at: hoursAgo(20),
    },
    {
      title: "تطورات المشهد الاقتصادي الإقليمي ومباحثات لتعزيز الربط التجاري والطاقة",
      subtitle: "اتفاقيات جديدة تفتح آفاقاً أوسع للاستثمار والنقل عبر العراق",
      slug: "regional-economy-trade-talks",
      category_slug: "iraq-world",
      summary:
        "شهدت العاصمة بغداد سلسلة لقاءات اقتصادية رفيعة المستوى لبحث مشاريع الربط السككي والطاقة الكهربائية وتسهيل التبادل التجاري مع دول الجوار.",
      content: `بحثت لجان اقتصادية مشتركة في بغداد آليات تفعيل مشاريع النقل الإقليمي وتبادل الطاقة الكهربائية، بما يسهم في تعزيز موقع العراق كمحور تجاري مهم في المنطقة.\n\nوأكد خبراء اقتصاديون أن استقرار بيئة الاستثمار وتطوير البنية التحتية للموانئ والطرق السريعة سيعود بمنافع مباشرة على السوق المحلية وفرص التشغيل.\n\nوتتجه الأنظار إلى الحزم الاستثمارية المقبلة التي تستهدف قطاعات الصناعة والزراعة والخدمات اللوجستية.`,
      image_url: "/images/news/iraq-press.jpg",
      author: "قسم الأخبار الدولية",
      is_featured: 0,
      is_breaking: 0,
      facebook_url: "",
      video_url: "",
      views: 710,
      published_at: hoursAgo(26),
    },
  ];
}

// ==========================================
// In-Memory Fallback Store (when DATABASE_URL is unset and node:sqlite is unavailable)
// ==========================================
interface MemoryStore {
  categories: Category[];
  articles: Article[];
  breaking: BreakingItem[];
  settings: Record<string, string>;
  nextArticleId: number;
  nextBreakingId: number;
}

let memoryStore: MemoryStore | null = null;

function getMemoryStore(): MemoryStore {
  if (memoryStore) return memoryStore;
  const categories: Category[] = getSeedCategories().map(([slug, name, description, sort_order], i) => ({
    id: i + 1,
    slug,
    name,
    description,
    sort_order,
  }));
  const catMap = new Map(categories.map((c) => [c.slug, c.name]));
  const articles: Article[] = getSeedArticles().map((a, i) => ({
    ...a,
    id: i + 1,
    category_name: catMap.get(a.category_slug) || "أخبار",
    created_at: a.published_at,
  }));
  const breaking: BreakingItem[] = [
    {
      id: 1,
      text: "افتتاح المرحلة الأولى من تأهيل المدخل الرئيسي لقضاء اليوسفية وتوسعة الفلكة المركزية",
      article_id: 1,
      is_active: 1,
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      text: "مجلس الوزراء يناقش حزمة مشاريع خدمية واستثمارية لأطراف بغداد والمحافظات",
      article_id: 3,
      is_active: 1,
      created_at: new Date().toISOString(),
    },
    {
      id: 3,
      text: "انطلاق حملة موسعة لتطهير القنوات الإروائية ودعم مزارعي اليوسفية",
      article_id: 2,
      is_active: 1,
      created_at: new Date().toISOString(),
    },
  ];
  memoryStore = {
    categories,
    articles,
    breaking,
    settings: {
      site_name: "يوسفية بلس",
      site_tagline: "منصة إخبارية مستقلة تنقل نبض اليوسفية والعراق لحظة بلحظة",
      facebook_page_url: "https://www.facebook.com/yousufiyaplus",
      facebook_page_name: "يوسفية بلس - Yousufiya Plus",
    },
    nextArticleId: articles.length + 1,
    nextBreakingId: breaking.length + 1,
  };
  return memoryStore;
}

// ==========================================
// SQLite Backend (Local Development)
// ==========================================
function getSqlite(): DatabaseSyncType | null {
  if (sqliteUnavailable) return null;
  if (sqliteInstance) return sqliteInstance;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    // Use indirect require so bundlers don't fail if node:sqlite isn't present in serverless
    // eslint-disable-next-line no-eval
    const req = eval("require") as NodeRequire;
    const { DatabaseSync } = req("node:sqlite") as {
      DatabaseSync: new (p: string) => DatabaseSyncType;
    };
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");

    db.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        sort_order INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        subtitle TEXT DEFAULT '',
        slug TEXT UNIQUE NOT NULL,
        category_slug TEXT NOT NULL,
        summary TEXT NOT NULL,
        content TEXT NOT NULL,
        image_url TEXT NOT NULL,
        author TEXT DEFAULT 'هيئة تحرير يوسفية بلس',
        is_featured INTEGER DEFAULT 0,
        is_breaking INTEGER DEFAULT 0,
        facebook_url TEXT DEFAULT '',
        video_url TEXT DEFAULT '',
        views INTEGER DEFAULT 0,
        published_at TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS breaking_news (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        article_id INTEGER,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    const catCount = db.prepare("SELECT COUNT(*) as count FROM categories").get() as { count: number };
    if (catCount.count === 0) {
      const insertCat = db.prepare(
        "INSERT INTO categories (slug, name, description, sort_order) VALUES (?, ?, ?, ?)"
      );
      for (const [slug, name, desc, order] of getSeedCategories()) {
        insertCat.run(slug, name, desc, order);
      }
    }

    const settingsCount = db.prepare("SELECT COUNT(*) as count FROM settings").get() as { count: number };
    if (settingsCount.count === 0) {
      const insertSetting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
      insertSetting.run("site_name", "يوسفية بلس");
      insertSetting.run("site_tagline", "منصة إخبارية مستقلة تنقل نبض اليوسفية والعراق لحظة بلحظة");
      insertSetting.run("facebook_page_url", "https://www.facebook.com/yousufiyaplus");
      insertSetting.run("facebook_page_name", "يوسفية بلس - Yousufiya Plus");
    }

    const artCount = db.prepare("SELECT COUNT(*) as count FROM articles").get() as { count: number };
    if (artCount.count === 0) {
      const insertArt = db.prepare(`
        INSERT INTO articles (
          title, subtitle, slug, category_slug, summary, content, image_url,
          author, is_featured, is_breaking, facebook_url, video_url, views, published_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const a of getSeedArticles()) {
        insertArt.run(
          a.title,
          a.subtitle,
          a.slug,
          a.category_slug,
          a.summary,
          a.content,
          a.image_url,
          a.author,
          a.is_featured,
          a.is_breaking,
          a.facebook_url,
          a.video_url,
          a.views,
          a.published_at
        );
      }
    }

    const breakingCount = db.prepare("SELECT COUNT(*) as count FROM breaking_news").get() as { count: number };
    if (breakingCount.count === 0) {
      const insertBreaking = db.prepare(
        "INSERT INTO breaking_news (text, article_id, is_active) VALUES (?, ?, 1)"
      );
      insertBreaking.run("افتتاح المرحلة الأولى من تأهيل المدخل الرئيسي لقضاء اليوسفية وتوسعة الفلكة المركزية", 1);
      insertBreaking.run("مجلس الوزراء يناقش حزمة مشاريع خدمية واستثمارية لأطراف بغداد والمحافظات", 3);
      insertBreaking.run("انطلاق حملة موسعة لتطهير القنوات الإروائية ودعم مزارعي اليوسفية", 2);
    }

    sqliteInstance = db;
    return db;
  } catch (err) {
    console.warn("SQLite unavailable, falling back to in-memory store:", err);
    sqliteUnavailable = true;
    return null;
  }
}

// ==========================================
// Postgres / Neon Backend (Vercel Free Tier)
// ==========================================
async function ensurePgInit() {
  if (pgInitialized) return;
  const sql = neon(POSTGRES_CONN);

  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS articles (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      slug TEXT UNIQUE NOT NULL,
      category_slug TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT NOT NULL,
      author TEXT DEFAULT 'هيئة تحرير يوسفية بلس',
      is_featured INTEGER DEFAULT 0,
      is_breaking INTEGER DEFAULT 0,
      facebook_url TEXT DEFAULT '',
      video_url TEXT DEFAULT '',
      views INTEGER DEFAULT 0,
      published_at TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS breaking_news (
      id SERIAL PRIMARY KEY,
      text TEXT NOT NULL,
      article_id INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `;

  const catCount = await sql`SELECT COUNT(*)::int as count FROM categories`;
  if ((catCount[0]?.count ?? 0) === 0) {
    for (const [slug, name, desc, order] of getSeedCategories()) {
      await sql`
        INSERT INTO categories (slug, name, description, sort_order)
        VALUES (${slug}, ${name}, ${desc}, ${order})
        ON CONFLICT (slug) DO NOTHING
      `;
    }
  }

  const setCount = await sql`SELECT COUNT(*)::int as count FROM settings`;
  if ((setCount[0]?.count ?? 0) === 0) {
    await sql`INSERT INTO settings (key, value) VALUES ('site_name', 'يوسفية بلس') ON CONFLICT (key) DO NOTHING`;
    await sql`INSERT INTO settings (key, value) VALUES ('site_tagline', 'منصة إخبارية مستقلة تنقل نبض اليوسفية والعراق لحظة بلحظة') ON CONFLICT (key) DO NOTHING`;
    await sql`INSERT INTO settings (key, value) VALUES ('facebook_page_url', 'https://www.facebook.com/yousufiyaplus') ON CONFLICT (key) DO NOTHING`;
    await sql`INSERT INTO settings (key, value) VALUES ('facebook_page_name', 'يوسفية بلس - Yousufiya Plus') ON CONFLICT (key) DO NOTHING`;
  }

  const artCount = await sql`SELECT COUNT(*)::int as count FROM articles`;
  if ((artCount[0]?.count ?? 0) === 0) {
    for (const a of getSeedArticles()) {
      await sql`
        INSERT INTO articles (
          title, subtitle, slug, category_slug, summary, content, image_url,
          author, is_featured, is_breaking, facebook_url, video_url, views, published_at
        ) VALUES (
          ${a.title}, ${a.subtitle}, ${a.slug}, ${a.category_slug}, ${a.summary}, ${a.content},
          ${a.image_url}, ${a.author}, ${a.is_featured}, ${a.is_breaking}, ${a.facebook_url},
          ${a.video_url}, ${a.views}, ${a.published_at}
        ) ON CONFLICT (slug) DO NOTHING
      `;
    }
  }

  const brkCount = await sql`SELECT COUNT(*)::int as count FROM breaking_news`;
  if ((brkCount[0]?.count ?? 0) === 0) {
    await sql`INSERT INTO breaking_news (text, article_id, is_active) VALUES ('افتتاح المرحلة الأولى من تأهيل المدخل الرئيسي لقضاء اليوسفية وتوسعة الفلكة المركزية', 1, 1)`;
    await sql`INSERT INTO breaking_news (text, article_id, is_active) VALUES ('مجلس الوزراء يناقش حزمة مشاريع خدمية واستثمارية لأطراف بغداد والمحافظات', 3, 1)`;
    await sql`INSERT INTO breaking_news (text, article_id, is_active) VALUES ('انطلاق حملة موسعة لتطهير القنوات الإروائية ودعم مزارعي اليوسفية', 2, 1)`;
  }

  pgInitialized = true;
}

// ==========================================
// Unified Async Data Access API
// ==========================================
export async function getCategories(): Promise<Category[]> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = await sql`SELECT * FROM categories ORDER BY sort_order ASC`;
    return toPlain(rows as unknown as Category[]);
  }
  const db = getSqlite();
  if (!db) return getMemoryStore().categories;
  return toPlain(
    db.prepare("SELECT * FROM categories ORDER BY sort_order ASC").all() as unknown as Category[]
  );
}

export async function getArticles(options?: {
  category?: string;
  featured?: boolean;
  limit?: number;
  search?: string;
}): Promise<Article[]> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const cat = options?.category || null;
    const feat = options?.featured ? 1 : null;
    const search = options?.search ? `%${options.search}%` : null;
    const limit = options?.limit || 100;

    const rows = await sql`
      SELECT a.*, c.name as category_name
      FROM articles a
      LEFT JOIN categories c ON a.category_slug = c.slug
      WHERE (${cat}::text IS NULL OR a.category_slug = ${cat})
        AND (${feat}::int IS NULL OR a.is_featured = ${feat})
        AND (${search}::text IS NULL OR a.title ILIKE ${search} OR a.summary ILIKE ${search} OR a.content ILIKE ${search})
      ORDER BY a.published_at DESC, a.id DESC
      LIMIT ${limit}
    `;
    return toPlain(rows as unknown as Article[]);
  }

  const db = getSqlite();
  if (!db) {
    let list = [...getMemoryStore().articles];
    if (options?.category) list = list.filter((a) => a.category_slug === options.category);
    if (options?.featured) list = list.filter((a) => a.is_featured === 1);
    if (options?.search) {
      const q = options.search.toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => b.published_at.localeCompare(a.published_at) || b.id - a.id);
    if (options?.limit) list = list.slice(0, options.limit);
    return list;
  }

  let query = `
    SELECT a.*, c.name as category_name
    FROM articles a
    LEFT JOIN categories c ON a.category_slug = c.slug
    WHERE 1=1
  `;
  const params: (string | number)[] = [];

  if (options?.category) {
    query += " AND a.category_slug = ?";
    params.push(options.category);
  }
  if (options?.featured) {
    query += " AND a.is_featured = 1";
  }
  if (options?.search) {
    query += " AND (a.title LIKE ? OR a.summary LIKE ? OR a.content LIKE ?)";
    const q = `%${options.search}%`;
    params.push(q, q, q);
  }

  query += " ORDER BY a.published_at DESC, a.id DESC";
  if (options?.limit) {
    query += " LIMIT ?";
    params.push(options.limit);
  }

  return toPlain(db.prepare(query).all(...params) as unknown as Article[]);
}

export async function getMostReadArticles(limit = 5): Promise<Article[]> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = await sql`
      SELECT a.*, c.name as category_name
      FROM articles a
      LEFT JOIN categories c ON a.category_slug = c.slug
      ORDER BY a.views DESC
      LIMIT ${limit}
    `;
    return toPlain(rows as unknown as Article[]);
  }

  const db = getSqlite();
  if (!db) {
    return [...getMemoryStore().articles]
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);
  }

  return toPlain(
    db
      .prepare(
        `SELECT a.*, c.name as category_name
         FROM articles a
         LEFT JOIN categories c ON a.category_slug = c.slug
         ORDER BY a.views DESC
         LIMIT ?`
      )
      .all(limit) as unknown as Article[]
  );
}

export async function getArticleById(id: number): Promise<Article | undefined> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = await sql`
      SELECT a.*, c.name as category_name
      FROM articles a
      LEFT JOIN categories c ON a.category_slug = c.slug
      WHERE a.id = ${id}
    `;
    return rows[0] ? toPlain(rows[0] as unknown as Article) : undefined;
  }

  const db = getSqlite();
  if (!db) {
    return getMemoryStore().articles.find((a) => a.id === id);
  }

  const row = db
    .prepare(
      `SELECT a.*, c.name as category_name
       FROM articles a
       LEFT JOIN categories c ON a.category_slug = c.slug
       WHERE a.id = ?`
    )
    .get(id) as unknown as Article | undefined;
  return row ? toPlain(row) : undefined;
}

export async function incrementArticleViews(id: number): Promise<void> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    await sql`UPDATE articles SET views = views + 1 WHERE id = ${id}`;
    return;
  }
  const db = getSqlite();
  if (!db) {
    const item = getMemoryStore().articles.find((a) => a.id === id);
    if (item) item.views += 1;
    return;
  }
  db.prepare("UPDATE articles SET views = views + 1 WHERE id = ?").run(id);
}

export async function getBreakingNews(onlyActive = true): Promise<BreakingItem[]> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = onlyActive
      ? await sql`SELECT * FROM breaking_news WHERE is_active = 1 ORDER BY id DESC`
      : await sql`SELECT * FROM breaking_news ORDER BY id DESC`;
    return toPlain(rows as unknown as BreakingItem[]);
  }

  const db = getSqlite();
  if (!db) {
    const list = getMemoryStore().breaking;
    return (onlyActive ? list.filter((b) => b.is_active === 1) : [...list]).sort(
      (a, b) => b.id - a.id
    );
  }

  const query = onlyActive
    ? "SELECT * FROM breaking_news WHERE is_active = 1 ORDER BY id DESC"
    : "SELECT * FROM breaking_news ORDER BY id DESC";
  return toPlain(db.prepare(query).all() as unknown as BreakingItem[]);
}

export async function getSettings(): Promise<Record<string, string>> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = (await sql`SELECT key, value FROM settings`) as { key: string; value: string }[];
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value;
    return map;
  }

  const db = getSqlite();
  if (!db) return { ...getMemoryStore().settings };

  const rows = db.prepare("SELECT key, value FROM settings").all() as unknown as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

export async function createArticle(data: {
  title: string;
  subtitle: string;
  slug: string;
  category_slug: string;
  summary: string;
  content: string;
  image_url: string;
  author: string;
  is_featured: number;
  is_breaking: number;
  facebook_url: string;
  video_url: string;
  published_at: string;
}): Promise<number> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = await sql`
      INSERT INTO articles (
        title, subtitle, slug, category_slug, summary, content, image_url,
        author, is_featured, is_breaking, facebook_url, video_url, published_at
      ) VALUES (
        ${data.title}, ${data.subtitle}, ${data.slug}, ${data.category_slug}, ${data.summary},
        ${data.content}, ${data.image_url}, ${data.author}, ${data.is_featured}, ${data.is_breaking},
        ${data.facebook_url}, ${data.video_url}, ${data.published_at}
      ) RETURNING id
    `;
    const newId = Number(rows[0]?.id);
    if (data.is_breaking) {
      await sql`INSERT INTO breaking_news (text, article_id, is_active) VALUES (${data.title}, ${newId}, 1)`;
    }
    return newId;
  }

  const db = getSqlite();
  if (!db) {
    const store = getMemoryStore();
    const id = store.nextArticleId++;
    const cat = store.categories.find((c) => c.slug === data.category_slug);
    store.articles.unshift({
      ...data,
      id,
      category_name: cat?.name || "أخبار",
      views: 0,
      created_at: data.published_at,
    });
    if (data.is_breaking) {
      store.breaking.unshift({
        id: store.nextBreakingId++,
        text: data.title,
        article_id: id,
        is_active: 1,
        created_at: data.published_at,
      });
    }
    return id;
  }

  const result = db
    .prepare(
      `INSERT INTO articles (
        title, subtitle, slug, category_slug, summary, content, image_url,
        author, is_featured, is_breaking, facebook_url, video_url, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.title,
      data.subtitle,
      data.slug,
      data.category_slug,
      data.summary,
      data.content,
      data.image_url,
      data.author,
      data.is_featured,
      data.is_breaking,
      data.facebook_url,
      data.video_url,
      data.published_at
    );
  const newId = Number(result.lastInsertRowid);
  if (data.is_breaking) {
    db.prepare("INSERT INTO breaking_news (text, article_id, is_active) VALUES (?, ?, 1)").run(
      data.title,
      newId
    );
  }
  return newId;
}

export async function updateArticle(id: number, data: Partial<Article>): Promise<void> {
  const existing = await getArticleById(id);
  if (!existing) return;

  const title = data.title ?? existing.title;
  const subtitle = data.subtitle ?? existing.subtitle;
  const category_slug = data.category_slug ?? existing.category_slug;
  const summary = data.summary ?? existing.summary;
  const content = data.content ?? existing.content;
  const image_url = data.image_url ?? existing.image_url;
  const author = data.author ?? existing.author;
  const is_featured = data.is_featured !== undefined ? (data.is_featured ? 1 : 0) : existing.is_featured;
  const is_breaking = data.is_breaking !== undefined ? (data.is_breaking ? 1 : 0) : existing.is_breaking;
  const facebook_url = data.facebook_url ?? existing.facebook_url;
  const video_url = data.video_url ?? existing.video_url;

  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    await sql`
      UPDATE articles SET
        title = ${title}, subtitle = ${subtitle}, category_slug = ${category_slug},
        summary = ${summary}, content = ${content}, image_url = ${image_url},
        author = ${author}, is_featured = ${is_featured}, is_breaking = ${is_breaking},
        facebook_url = ${facebook_url}, video_url = ${video_url}
      WHERE id = ${id}
    `;
    return;
  }

  const db = getSqlite();
  if (!db) {
    const store = getMemoryStore();
    const idx = store.articles.findIndex((a) => a.id === id);
    if (idx !== -1) {
      const cat = store.categories.find((c) => c.slug === category_slug);
      store.articles[idx] = {
        ...store.articles[idx],
        title,
        subtitle,
        category_slug,
        category_name: cat?.name || store.articles[idx].category_name,
        summary,
        content,
        image_url,
        author,
        is_featured,
        is_breaking,
        facebook_url,
        video_url,
      };
    }
    return;
  }

  db.prepare(
    `UPDATE articles SET
      title = ?, subtitle = ?, category_slug = ?, summary = ?, content = ?,
      image_url = ?, author = ?, is_featured = ?, is_breaking = ?, facebook_url = ?, video_url = ?
    WHERE id = ?`
  ).run(
    title,
    subtitle,
    category_slug,
    summary,
    content,
    image_url,
    author,
    is_featured,
    is_breaking,
    facebook_url,
    video_url,
    id
  );
}

export async function deleteArticle(id: number): Promise<void> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    await sql`DELETE FROM breaking_news WHERE article_id = ${id}`;
    await sql`DELETE FROM articles WHERE id = ${id}`;
    return;
  }
  const db = getSqlite();
  if (!db) {
    const store = getMemoryStore();
    store.breaking = store.breaking.filter((b) => b.article_id !== id);
    store.articles = store.articles.filter((a) => a.id !== id);
    return;
  }
  db.prepare("DELETE FROM breaking_news WHERE article_id = ?").run(id);
  db.prepare("DELETE FROM articles WHERE id = ?").run(id);
}

export async function addBreakingNews(text: string, articleId: number | null = null): Promise<number> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    const rows = await sql`
      INSERT INTO breaking_news (text, article_id, is_active) VALUES (${text}, ${articleId}, 1) RETURNING id
    `;
    return Number(rows[0]?.id);
  }
  const db = getSqlite();
  if (!db) {
    const store = getMemoryStore();
    const id = store.nextBreakingId++;
    store.breaking.unshift({
      id,
      text,
      article_id: articleId,
      is_active: 1,
      created_at: new Date().toISOString(),
    });
    return id;
  }
  const res = db
    .prepare("INSERT INTO breaking_news (text, article_id, is_active) VALUES (?, ?, 1)")
    .run(text, articleId);
  return Number(res.lastInsertRowid);
}

export async function toggleBreakingNews(id: number, isActive: number): Promise<void> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    await sql`UPDATE breaking_news SET is_active = ${isActive} WHERE id = ${id}`;
    return;
  }
  const db = getSqlite();
  if (!db) {
    const item = getMemoryStore().breaking.find((b) => b.id === id);
    if (item) item.is_active = isActive;
    return;
  }
  db.prepare("UPDATE breaking_news SET is_active = ? WHERE id = ?").run(isActive, id);
}

export async function deleteBreakingNews(id: number): Promise<void> {
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    await sql`DELETE FROM breaking_news WHERE id = ${id}`;
    return;
  }
  const db = getSqlite();
  if (!db) {
    const store = getMemoryStore();
    store.breaking = store.breaking.filter((b) => b.id !== id);
    return;
  }
  db.prepare("DELETE FROM breaking_news WHERE id = ?").run(id);
}

export async function updateSettings(updates: Record<string, string>): Promise<void> {
  const allowedKeys = ["site_name", "site_tagline", "facebook_page_url", "facebook_page_name"];
  if (USE_POSTGRES) {
    await ensurePgInit();
    const sql = neon(POSTGRES_CONN);
    for (const key of allowedKeys) {
      if (typeof updates[key] === "string") {
        await sql`
          INSERT INTO settings (key, value) VALUES (${key}, ${updates[key].trim()})
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
        `;
      }
    }
    return;
  }

  const db = getSqlite();
  if (!db) {
    const store = getMemoryStore();
    for (const key of allowedKeys) {
      if (typeof updates[key] === "string") {
        store.settings[key] = updates[key].trim();
      }
    }
    return;
  }

  const upsert = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  );
  for (const key of allowedKeys) {
    if (typeof updates[key] === "string") {
      upsert.run(key, updates[key].trim());
    }
  }
}
