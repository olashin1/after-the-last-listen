// Security headers for every response (docs/security.md §6), set in next.config.ts.
//
// The Content Security Policy has no nonces: the app uses Partial Prerendering, which Next's CSP
// guide says can't carry per-request nonces, so inline scripts are allowed with 'unsafe-inline' (the
// guide's "Without Nonces" setup). It still blocks scripts from other sites, framing, plugins, and
// forms or <base> tags pointing elsewhere. React escaping remains the main defence against XSS.

export type Header = { key: string; value: string };

type Options = {
  /** NEXT_PUBLIC_SUPABASE_URL: avatars load from it, and the browser uploads avatars to it. */
  supabaseUrl: string;
  /** `next dev` needs eval for React's debugging tools. Never true in a production build. */
  isDev: boolean;
};

/** Cover Art Archive covers redirect to archive.org file servers (ia800000.us.archive.org, …). */
const COVER_ART_SOURCES = ["https://coverartarchive.org", "https://archive.org", "https://*.archive.org"];

export function contentSecurityPolicy({ supabaseUrl, isDev }: Options): string {
  const supabase = new URL(supabaseUrl).origin;
  const directives: string[] = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${supabase} ${COVER_ART_SOURCES.join(" ")}`,
    "font-src 'self'",
    `connect-src 'self' ${supabase}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  // Only when the site is served over HTTPS. Locally (http://127.0.0.1) it would break avatars.
  if (supabase.startsWith("https://")) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export function securityHeaders(options: Options): Header[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    // Older browsers that don't know frame-ancestors.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    // Browsers ignore this over plain HTTP, so it's safe locally. Two years; no `preload` until the
    // domain is final.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ];
}
