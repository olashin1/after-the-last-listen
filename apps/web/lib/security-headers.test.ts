import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

const hosted = { supabaseUrl: "https://abcd.supabase.co", isDev: false };
const local = { supabaseUrl: "http://127.0.0.1:54321", isDev: true };

function directive(csp: string, name: string): string | undefined {
  return csp.split("; ").find((d) => d === name || d.startsWith(`${name} `));
}

describe("content security policy", () => {
  it("blocks framing, plugins and foreign scripts", () => {
    const csp = contentSecurityPolicy(hosted);
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "script-src")).toBe("script-src 'self' 'unsafe-inline'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
  });

  it("allows Supabase and Cover Art Archive images, and Supabase uploads", () => {
    const csp = contentSecurityPolicy(hosted);
    expect(directive(csp, "img-src")).toContain("https://abcd.supabase.co");
    expect(directive(csp, "img-src")).toContain("https://coverartarchive.org");
    expect(directive(csp, "img-src")).toContain("https://*.archive.org");
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://abcd.supabase.co");
  });

  it("uses only the Supabase origin, not a path", () => {
    const csp = contentSecurityPolicy({ ...hosted, supabaseUrl: "https://abcd.supabase.co/" });
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://abcd.supabase.co");
  });

  it("allows eval only in development", () => {
    expect(directive(contentSecurityPolicy(hosted), "script-src")).not.toContain("unsafe-eval");
    expect(directive(contentSecurityPolicy(local), "script-src")).toContain("'unsafe-eval'");
  });

  it("upgrades insecure requests only when Supabase is on HTTPS", () => {
    expect(directive(contentSecurityPolicy(hosted), "upgrade-insecure-requests")).toBeDefined();
    expect(directive(contentSecurityPolicy(local), "upgrade-insecure-requests")).toBeUndefined();
  });
});

describe("security headers", () => {
  it("includes the standard hardening headers", () => {
    const keys = securityHeaders(hosted).map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Strict-Transport-Security",
      ]),
    );
  });
});
