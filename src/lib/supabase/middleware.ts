import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export interface CspContext {
  nonce: string;
  header: string;
}

export async function updateSession(request: NextRequest, csp?: CspContext) {
  const next = () =>
    NextResponse.next({
      request: {
        headers: csp
          ? withCspHeaders(request.headers, csp)
          : request.headers,
      },
    });

  let supabaseResponse = next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = next();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthRoute =
    request.nextUrl.pathname.startsWith("/login") ||
    request.nextUrl.pathname.startsWith("/auth") ||
    request.nextUrl.pathname.startsWith("/forgot-password") ||
    request.nextUrl.pathname.startsWith("/reset-password") ||
    request.nextUrl.pathname.startsWith("/book");

  if (!user && !isAuthRoute && request.nextUrl.pathname !== "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Authenticated users on /login are handled by the login page itself,
  // which redirects based on profile status (active, maintenance, onboarding)
  // — bouncing them here unconditionally causes redirect loops for blocked users.

  return supabaseResponse;
}

function withCspHeaders(headers: Headers, csp: CspContext) {
  const forwarded = new Headers(headers);
  forwarded.set("x-nonce", csp.nonce);
  forwarded.set("Content-Security-Policy", csp.header);
  return forwarded;
}
