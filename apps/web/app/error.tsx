"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";

// Unexpected errors in a page. The root layout (header and footer) stays; global-error.tsx covers
// errors in the layout itself. In production, server errors arrive with only a digest, never the
// message, so nothing sensitive reaches the browser.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-plum-500">This page didn&apos;t load. It&apos;s usually temporary, so try again in a moment.</p>
      <div className="flex items-center gap-4 text-sm">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-iris-600 px-4 py-2 font-medium text-white hover:bg-iris-700"
        >
          Try again
        </button>
        <Link href="/" className="underline">Home</Link>
      </div>
      {digest && <p className="text-xs text-plum-400">Error reference: {digest}</p>}
    </main>
  );
}
