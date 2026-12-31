import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import login from "../login/index.js";

test("Access gate only issues tickets for the configured, verified owner", async (t) => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const key = await exportJWK(publicKey);
  const env = {
    OWNER_EMAIL: "owner@example.com",
    POLICY_AUD: "app",
    TEAM_DOMAIN: "https://test.cloudflareaccess.com",
  };
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(String(url), env.TEAM_DOMAIN + "/cdn-cgi/access/certs");
    return Response.json({ keys: [key] });
  });
  const state = crypto.randomUUID();
  let ticket;
  env.DB = {
    prepare: () => ({
      bind: (...params) => ({
        run: () => {
          ticket = params;
        },
      }),
    }),
  };
  const request = (jwt) =>
    new Request("https://login.example.com/?state=" + state, {
      headers: jwt ? { "Cf-Access-Jwt-Assertion": jwt } : {},
    });
  const token = (email = env.OWNER_EMAIL, aud = "app", exp = "1m") =>
    new SignJWT({ email })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(env.TEAM_DOMAIN)
      .setAudience(aud)
      .setExpirationTime(exp)
      .sign(privateKey);
  assert.equal((await login.fetch(request(), {})).status, 403);
  for (const jwt of [
    await token("guest@example.com"),
    await token(undefined, "another app"),
    await token(undefined, "0s"),
  ]) {
    assert.equal((await login.fetch(request(jwt), env)).status, 403);
  }
  assert.equal(ticket, undefined);
  const res = await login.fetch(request(await token()), env);
  assert.equal(res.status, 302);
  assert.equal(ticket[1], state);
  assert.match(ticket[0], /^[a-f0-9]{64}$/);
  assert.match(res.headers.get("Location"), /^https:\/\/img-maker\.pages\.dev\/#ticket=[a-f0-9-]{72}$/);
});
