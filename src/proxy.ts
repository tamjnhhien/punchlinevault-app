import { NextResponse, type NextRequest } from "next/server";

/**
 * Optional password for the whole app. PunchlineVault has no accounts, so without
 * VAULT_PASSWORD anyone who knows the URL of a deployment can edit its content.
 */
export function proxy(request: NextRequest) {
  const password = process.env.VAULT_PASSWORD;
  if (!password) return NextResponse.next();

  const [scheme, encoded] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && encoded) {
    // Any user name is accepted; only the password counts.
    const credentials = Buffer.from(encoded, "base64").toString("utf8");
    if (credentials.slice(credentials.indexOf(":") + 1) === password) return NextResponse.next();
  }
  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="PunchlineVault", charset="UTF-8"' },
  });
}

export const config = {
  // Browsers fetch the manifest and icons without credentials, and so do health checks.
  matcher: ["/((?!_next/static|manifest\\.json|icons/|api/health$).*)"],
};
