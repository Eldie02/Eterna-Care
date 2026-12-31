import { NextResponse, type NextRequest } from "next/server";
import {
  getAuthCookieName,
  getDefaultHomeForActor,
  verifySessionToken,
} from "@/lib/auth/session-token";
import type { ActorCode } from "@/types/domain";

function isWorkspaceAllowed(actor: ActorCode, pathname: string): boolean {
  // ACT-05 (General Manager / System Admin) oversees all internal workspaces
  if (actor === "ACT-05") return true;

  if (pathname.startsWith("/workspace/operations")) {
    return actor === "ACT-02";
  }
  if (pathname.startsWith("/workspace/finance")) {
    return actor === "ACT-03";
  }
  if (pathname.startsWith("/workspace/inventory")) {
    return actor === "ACT-04";
  }
  if (
    pathname.startsWith("/workspace/admin") ||
    pathname.startsWith("/workspace/integrations")
  ) {
    return false;
  }
  // Base /workspace entry redirects inside page/layout
  if (pathname === "/workspace") {
    return actor === "ACT-02" || actor === "ACT-03" || actor === "ACT-04";
  }
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const cookieName = getAuthCookieName();
  const rawToken = request.cookies.get(cookieName)?.value;
  const tokenPayload = await verifySessionToken(rawToken);

  if (pathname.startsWith("/portal")) {
    if (!tokenPayload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    // Family Portal is for ACT-01 (and ACT-05 General Manager inspection)
    if (tokenPayload.act !== "ACT-01" && tokenPayload.act !== "ACT-05") {
      return NextResponse.redirect(
        new URL(getDefaultHomeForActor(tokenPayload.act), request.url)
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/workspace")) {
    if (!tokenPayload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    if (tokenPayload.act === "ACT-01") {
      return NextResponse.redirect(new URL("/portal", request.url));
    }
    if (pathname === "/workspace") {
      return NextResponse.redirect(
        new URL(getDefaultHomeForActor(tokenPayload.act), request.url)
      );
    }
    if (!isWorkspaceAllowed(tokenPayload.act, pathname)) {
      return NextResponse.redirect(
        new URL(getDefaultHomeForActor(tokenPayload.act), request.url)
      );
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/portal/:path*", "/workspace/:path*"],
};
