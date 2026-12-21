"use client"; // Error boundaries must be Client Components.

import "./globals.css";

// Errors in the root layout itself, where error.tsx can't help. It replaces the whole document, so
// it brings its own <html>, <body> and styles, and can't export metadata (hence <title>).
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <title>Something went wrong · After the Last Listen</title>
        <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-plum-500">After the Last Listen didn&apos;t load. Try again in a moment.</p>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-iris-600 px-4 py-2 text-sm font-medium text-white hover:bg-iris-700"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
