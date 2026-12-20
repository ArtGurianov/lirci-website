import Link from "next/link";

export default function NotFound() {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#08090a] px-4 text-center text-[#f2efe9]">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#f5a524]">
          404 · NOT FOUND
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[#8c939c]">
          The requested route does not exist on lirci.artgurianov.com.
        </p>
        <Link
          href="/en"
          className="mt-6 rounded-md border border-[#1e2227] bg-[#15181c] px-4 py-2 text-sm font-medium text-[#f2efe9] hover:border-[#f5a524]"
        >
          Back to /en
        </Link>
      </body>
    </html>
  );
}
