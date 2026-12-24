import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Space_Grotesk, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MotionProvider } from "@/components/motion-primitives";
import { fetchGitHubStats } from "@/lib/github";
import { buildPageMetadata, SITE_URL } from "@/lib/site";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#08090a",
  colorScheme: "dark",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });

  const pageMeta = buildPageMetadata({
    locale: locale as AppLocale,
    path: "",
    title: t("title"),
    description: t("description"),
  });

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: "LIRCI",
    authors: [{ name: "Art Gurianov", url: "https://github.com/ArtGurianov" }],
    creator: "Art Gurianov",
    keywords: [
      "LIRCI",
      "local CI",
      "Apple Silicon CI",
      "Lima VM",
      "resumable CI",
      "GitHub Actions local runner",
      "batch CI",
      "GitHub pull request batching",
      "integration PR CI",
      "AI engineering CI",
      "attested resume",
      "Rosetta AMD64 Docker",
    ],
    ...pageMeta,
    title: {
      default: t("title"),
      template: "%s · LIRCI",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const [messages, stats] = await Promise.all([
    getMessages(),
    fetchGitHubStats(),
  ]);

  return (
    <html
      lang={locale}
      className={`dark ${spaceGrotesk.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <MotionProvider>
            <div className="relative flex min-h-screen flex-col">
              <Navbar initialStars={stats.stars} />
              <main className="flex-1">{children}</main>
              <Footer />
            </div>
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
