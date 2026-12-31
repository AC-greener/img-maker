import { createRemoteJWKSet, jwtVerify } from "jose";

// Validate the Access application token even if the route's Access policy is disabled by mistake.
let keySet, issuer;
async function isOwner(request, env) {
  const jwt = request.headers.get("Cf-Access-Jwt-Assertion");
  if (
    !jwt ||
    !env.OWNER_EMAIL?.trim() ||
    !env.POLICY_AUD ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.TEAM_DOMAIN)
  )
    return false;
  if (issuer !== env.TEAM_DOMAIN) {
    issuer = env.TEAM_DOMAIN;
    keySet = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
  }
  try {
    const { payload } = await jwtVerify(jwt, keySet, {
      issuer,
      audience: env.POLICY_AUD,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "email"],
    });
    return (
      typeof payload.email === "string" &&
      payload.email.toLowerCase() === env.OWNER_EMAIL.trim().toLowerCase()
    );
  } catch {
    return false;
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url),
      state = url.searchParams.get("state");
    if (
      request.method !== "GET" ||
      url.pathname !== "/" ||
      !/^[\da-f-]{36}$/.test(state || "") ||
      !(await isOwner(request, env))
    )
      return new Response("请使用已授权的邮箱登录。", {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      });
    const code = crypto.randomUUID() + crypto.randomUUID();
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
    const digest = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT INTO identity VALUES (?,'ticket',unixepoch()+90,?)")
      .bind(digest, state)
      .run();
    return new Response(null, {
      status: 302,
      headers: {
        Location: "https://img-maker.pages.dev/#ticket=" + code,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  },
};
