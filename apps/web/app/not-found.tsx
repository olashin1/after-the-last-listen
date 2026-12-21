import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

// The 404 page: unknown URLs, and notFound() from album and profile pages.
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <p className="text-sm font-medium text-iris-600 dark:text-iris-400">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">This page has gone quiet</h1>
      <p className="text-plum-500">
        We couldn&apos;t find what you were looking for. The link may be wrong, or the page may have been removed.
      </p>
      <p className="flex gap-4 text-sm">
        <Link href="/" className="underline">Home</Link>
        <Link href="/search" className="underline">Search albums</Link>
      </p>
    </main>
  );
}
