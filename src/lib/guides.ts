import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import type { AppLocale } from "@/i18n/routing";

export interface GuideLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface GuideMeta {
  slug: string;
  order: number;
  category: string;
  title: string;
  headline: string;
  description: string;
  keywords: string[];
  summary: string;
  updatedAt: string;
  readingTime: string;
  prerequisites: string[];
  relatedDocs: GuideLink[];
}

export interface GuideHeading {
  id: string;
  text: string;
}

export interface GuideArticle extends GuideMeta {
  locale: AppLocale;
  html: string;
  headings: GuideHeading[];
}

const CONTENT_ROOT = path.join(process.cwd(), "content", "guides");

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractH2Headings(html: string): GuideHeading[] {
  const headings: GuideHeading[] = [];
  const regex = /<h2\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    headings.push({
      id: match[1],
      text: stripHtmlTags(match[2]),
    });
  }
  return headings;
}

function parseMeta(slug: string, data: Record<string, unknown>): GuideMeta {
  return {
    slug,
    order: Number(data.order ?? 99),
    category: String(data.category ?? "Guide"),
    title: String(data.title ?? ""),
    headline: String(data.headline ?? data.title ?? ""),
    description: String(data.description ?? ""),
    keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
    summary: String(data.summary ?? ""),
    updatedAt: String(data.updatedAt ?? "2026-12-21"),
    readingTime: String(data.readingTime ?? "6 min"),
    prerequisites: Array.isArray(data.prerequisites)
      ? data.prerequisites.map(String)
      : [],
    relatedDocs: Array.isArray(data.relatedDocs)
      ? (data.relatedDocs as GuideLink[])
      : [],
  };
}

export function getAllGuideSlugs(): string[] {
  const enDir = path.join(CONTENT_ROOT, "en");
  if (!fs.existsSync(enDir)) return [];
  return fs
    .readdirSync(enDir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.replace(/\.md$/, ""))
    .sort();
}

export function getAllGuideMetas(locale: AppLocale): GuideMeta[] {
  const localeDir = path.join(CONTENT_ROOT, locale);
  if (!fs.existsSync(localeDir)) return [];
  const files = fs
    .readdirSync(localeDir)
    .filter((file) => file.endsWith(".md"));

  const items = files.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(localeDir, file), "utf8");
    const { data } = matter(raw);
    return parseMeta(slug, data);
  });

  return items.sort((a, b) => a.order - b.order);
}

export async function getGuideArticle(
  locale: AppLocale,
  slug: string
): Promise<GuideArticle | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const filePath = path.join(CONTENT_ROOT, locale, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  const processed = await remark()
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeStringify)
    .process(content);

  const html = String(processed);
  return {
    locale,
    ...parseMeta(slug, data),
    html,
    headings: extractH2Headings(html),
  };
}
