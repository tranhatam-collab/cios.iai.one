/**
 * R1 Workers contract tests (E3–E9 subset) against the Worker fetch handler
 * with in-memory env (no D1 / KV required).
 */
import { describe, expect, it } from "vitest";

import worker from "../services/api/src/worker.ts";
import { signHs256Jwt } from "../services/api/src/lib/jwt-sign.ts";
import type { WorkerEnv } from "../services/api/src/lib/persistence.ts";

const JWT_SECRET = "r1-test-jwt-secret-at-least-32-chars";
const FLOW_SECRET = "r1-test-flow-webhook-secret";

function tokenFor(role: string, expiresInSec = 3600): Promise<string> {
  return signHs256Jwt(
    { sub: `r1-${role}`, role, iss: "cios.iai.one", aud: "cios-workers-api" },
    JWT_SECRET,
    expiresInSec
  );
}

function makeEnv(overrides: Partial<WorkerEnv> = {}): WorkerEnv {
  return {
    JWT_SECRET,
    FLOW_WEBHOOK_SECRET: FLOW_SECRET,
    ALLOW_DEMO_SEED: "false",
    API_CONTRACT: "phase2-workers-v1",
    ...overrides
  } as WorkerEnv;
}

async function call(
  env: WorkerEnv,
  method: string,
  path: string,
  init: { body?: unknown; token?: string; headers?: Record<string, string> } = {}
) {
  const headers: Record<string, string> = {
    ...(init.headers ?? {})
  };
  if (init.body !== undefined) {
    headers["content-type"] = "application/json";
  }
  if (init.token) {
    headers.authorization = `Bearer ${init.token}`;
  }
  const request = new Request(`https://cios-workers-api.test${path}`, {
    method,
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined
  });
  const response = await worker.fetch(request, env);
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: response.status, json, response };
}

describe("Workers R1 contract", () => {
  it("E4: register ignores client role:admin and assigns sales_rep", async () => {
    const env = makeEnv();
    const email = `r1_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const reg = await call(env, "POST", "/v1/auth/register", {
      body: { email, password: "password123", role: "admin", displayName: "R1" }
    });
    expect(reg.status).toBe(200);
    const member = (reg.json.data as { member: { role: string } }).member;
    expect(member.role).toBe("sales_rep");

    const session = await call(env, "POST", "/v1/auth/session", {
      body: { email, password: "password123" }
    });
    expect(session.status).toBe(200);
    const token = (session.json.data as { token: string }).token;
    expect(token).toBeTruthy();

    const me = await call(env, "GET", "/v1/auth/me", { token });
    expect(me.status).toBe(200);

    // C3-04: sales_rep maps to observer — no write on shared demo workspace.
    const ingest = await call(env, "POST", "/v1/events/ingest", {
      token,
      headers: { "Idempotency-Key": `r1-${crypto.randomUUID()}` },
      body: {
        source: "r1",
        event_type: "system.test",
        occurred_at: new Date().toISOString(),
        payload: { ok: true },
        entity_refs: []
      }
    });
    expect(ingest.status).toBe(403);
  });

  it("C3-05: simulations and governance approvals return 501 not fake success", async () => {
    const env = makeEnv();
    const sim = await call(env, "POST", "/v1/simulations/run", {
      token: await tokenFor("operator"),
      body: {
        scenario_name: "x",
        base_state_ref: "s",
        input_parameters: {},
        time_horizon: "1d"
      }
    });
    expect(sim.status).toBe(501);
    expect((sim.json.error as { code: string }).code).toBe("NOT_IMPLEMENTED");

    const approval = await call(env, "POST", "/v1/governance/approvals", {
      token: await tokenFor("governor"),
      body: { request_id: "req_1", decision: "approve", reason: "test" }
    });
    expect(approval.status).toBe(501);
    expect((approval.json.error as { code: string }).code).toBe("NOT_IMPLEMENTED");
  });

  it("E2: wrong password returns 401", async () => {
    const env = makeEnv();
    const email = `r1_bad_${crypto.randomUUID().slice(0, 8)}@example.com`;
    await call(env, "POST", "/v1/auth/register", {
      body: { email, password: "password123" }
    });
    const session = await call(env, "POST", "/v1/auth/session", {
      body: { email, password: "wrong-password" }
    });
    expect(session.status).toBe(401);
  });

  it("E3: demo seed disabled by default → demo login 401", async () => {
    const env = makeEnv({ ALLOW_DEMO_SEED: "false" });
    const session = await call(env, "POST", "/v1/auth/session", {
      body: { email: "demo@iai.one", password: "demo123456" }
    });
    expect(session.status).toBe(401);
  });

  it("E5: logout revoke → me returns 401", async () => {
    const env = makeEnv();
    const email = `r1_out_${crypto.randomUUID().slice(0, 8)}@example.com`;
    await call(env, "POST", "/v1/auth/register", {
      body: { email, password: "password123" }
    });
    const session = await call(env, "POST", "/v1/auth/session", {
      body: { email, password: "password123" }
    });
    const token = (session.json.data as { token: string }).token;

    const logout = await call(env, "POST", "/v1/auth/logout", { token, body: {} });
    expect(logout.status).toBe(200);

    const me = await call(env, "GET", "/v1/auth/me", { token });
    expect(me.status).toBe(401);
  });

  it("E7/E8: bootstrap, overview, CRM, discovery require auth and succeed with JWT", async () => {
    const env = makeEnv();
    const email = `r1_prod_${crypto.randomUUID().slice(0, 8)}@example.com`;
    await call(env, "POST", "/v1/auth/register", {
      body: { email, password: "password123" }
    });
    const session = await call(env, "POST", "/v1/auth/session", {
      body: { email, password: "password123" }
    });
    const token = (session.json.data as { token: string }).token;

    expect((await call(env, "GET", "/v1/bootstrap")).status).toBe(401);
    expect((await call(env, "GET", "/v1/crm/organizations")).status).toBe(401);

    const bootstrap = await call(env, "GET", "/v1/bootstrap", { token });
    expect(bootstrap.status).toBe(200);
    expect(bootstrap.json.ok).toBe(true);

    const overview = await call(env, "GET", "/v1/overview", { token });
    expect(overview.status).toBe(200);

    const orgs = await call(env, "GET", "/v1/crm/organizations", { token });
    expect(orgs.status).toBe(200);
    const orgData = orgs.json.data as { organizations: unknown[] };
    expect(Array.isArray(orgData.organizations)).toBe(true);
    expect(orgData.organizations.length).toBeGreaterThan(0);

    const sources = await call(env, "GET", "/v1/discovery/sources", { token });
    expect(sources.status).toBe(200);
    const queue = (sources.json.data as { queue: unknown[] }).queue;
    expect(Array.isArray(queue)).toBe(true);

    const audit = await call(env, "GET", "/v1/compliance/audit", { token });
    expect(audit.status).toBe(200);

    const review = await call(env, "GET", "/v1/review/queue", { token });
    expect(review.status).toBe(200);
  });

  it("E9: flow callback missing/invalid signature → 401; missing secret → CONFIG_ERROR", async () => {
    const env = makeEnv();
    const missing = await call(env, "POST", "/v1/flow/callback", {
      body: {
        flow_run_id: "fr_1",
        trigger_name: "t",
        status: "success",
        completed_at: new Date().toISOString(),
        trace_id: "tr_1"
      }
    });
    expect(missing.status).toBe(401);

    const noSecret = await call(
      makeEnv({ FLOW_WEBHOOK_SECRET: undefined }),
      "POST",
      "/v1/flow/callback",
      {
        body: {
          flow_run_id: "fr_1",
          trigger_name: "t",
          status: "success",
          completed_at: new Date().toISOString(),
          trace_id: "tr_1"
        },
        headers: { "x-flow-signature": "deadbeef" }
      }
    );
    expect(noSecret.status).toBe(500);
    expect((noSecret.json.error as { code: string }).code).toBe("CONFIG_ERROR");
  });

  it("E10-ish: homepage honesty — public product routes stay auth-gated", async () => {
    const env = makeEnv();
    for (const path of [
      "/v1/overview",
      "/v1/crm/organizations",
      "/v1/discovery/sources",
      "/v1/review/queue"
    ]) {
      const res = await call(env, "GET", path);
      expect(res.status).toBe(401);
    }
  });

  it("meta: release.commit reports the deployed GIT_SHA (null when unset)", async () => {
    const deployed = await call(makeEnv({ GIT_SHA: "c0ffee1234" }), "GET", "/v1/meta");
    expect(deployed.status).toBe(200);
    const release = (deployed.json.data as { release: { commit: string | null } }).release;
    expect(release.commit).toBe("c0ffee1234");

    const local = await call(makeEnv(), "GET", "/v1/meta");
    expect((local.json.data as { release: { commit: string | null } }).release.commit).toBeNull();
  });

  it("CORS: disallowed origin is not reflected", async () => {
    const env = makeEnv();
    const request = new Request("https://cios-workers-api.test/v1/meta", {
      method: "GET",
      headers: { origin: "https://evil.example" }
    });
    const response = await worker.fetch(request, env);
    expect(response.headers.get("access-control-allow-origin")).not.toBe(
      "https://evil.example"
    );
  });

  it("CORS: old cios-iai-one.pages.dev origins are rejected; production Pages origins allowed", async () => {
    const env = makeEnv();
    const allowOrigin = async (origin: string) => {
      const request = new Request("https://cios-workers-api.test/v1/meta", {
        method: "OPTIONS",
        headers: { origin, "access-control-request-method": "GET" }
      });
      return (await worker.fetch(request, env)).headers.get("access-control-allow-origin");
    };

    for (const origin of [
      "https://cios-iai-one.pages.dev",
      "https://08e0d3ec.cios-iai-one.pages.dev",
      "https://main.cios-iai-one.pages.dev"
    ]) {
      expect(await allowOrigin(origin)).toBeNull();
    }
    for (const origin of [
      "https://cios.iai.one",
      "https://cios-iai-one-3ai.pages.dev",
      "https://56a11a09.cios-iai-one-3ai.pages.dev"
    ]) {
      expect(await allowOrigin(origin)).toBe(origin);
    }
  });

  it("tenant: register ignores client workspaceCode (no open join)", async () => {
    const env = makeEnv();
    const email = `r1_ws_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const reg = await call(env, "POST", "/v1/auth/register", {
      body: {
        email,
        password: "password123",
        workspaceCode: "victim-corp"
      }
    });
    expect(reg.status).toBe(200);
    const member = (reg.json.data as { member: { workspaceCode: string } }).member;
    expect(member.workspaceCode).toBe("demo");
  });

  it("R2 deferred CRM paths return 501 not org detail", async () => {
    const env = makeEnv();
    const email = `r1_501_${crypto.randomUUID().slice(0, 8)}@example.com`;
    await call(env, "POST", "/v1/auth/register", {
      body: { email, password: "password123" }
    });
    const session = await call(env, "POST", "/v1/auth/session", {
      body: { email, password: "password123" }
    });
    const token = (session.json.data as { token: string }).token;
    const enrich = await call(env, "GET", "/v1/crm/organizations/org_x/enrich", {
      token
    });
    expect(enrich.status).toBe(501);
    const payment = await call(env, "GET", "/v1/payment/plans", { token });
    expect(payment.status).toBe(501);
  });

  it("limits: JSON bodies over 256 KB are refused with 413 before they are parsed", async () => {
    const env = makeEnv();
    const email = `r1_big_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const padding = "x".repeat(300 * 1024);

    const login = await call(env, "POST", "/v1/auth/session", { body: { email, password: padding } });
    expect(login.status).toBe(413);
    expect((login.json.error as { code: string }).code).toBe("PAYLOAD_TOO_LARGE");

    const register = await call(env, "POST", "/v1/auth/register", { body: { email, password: padding } });
    expect(register.status).toBe(413);

    const ingest = await call(env, "POST", "/v1/events/ingest", {
      token: await tokenFor("operator"),
      headers: { "idempotency-key": `r1-big-${crypto.randomUUID()}` },
      body: { source: "r1", event_type: "system.big", occurred_at: "2026-04-03T00:00:00.000Z", payload: { padding }, entity_refs: [] }
    });
    expect(ingest.status).toBe(413);

    await call(env, "POST", "/v1/auth/register", { body: { email, password: "password123" } });
    const small = await call(env, "POST", "/v1/auth/session", { body: { email, password: "password123" } });
    expect(small.status).toBe(200);
  });

  it("authz: governor-only routes reject observers, operators and self-registered users", async () => {
    const env = makeEnv();
    const email = `r1_authz_${crypto.randomUUID().slice(0, 8)}@example.com`;
    await call(env, "POST", "/v1/auth/register", { body: { email, password: "password123", role: "root" } });
    const session = await call(env, "POST", "/v1/auth/session", { body: { email, password: "password123" } });
    const registered = (session.json.data as { token: string }).token;

    for (const token of [await tokenFor("observer"), await tokenFor("operator"), registered]) {
      expect((await call(env, "GET", "/v1/governance/audit", { token })).status).toBe(403);
      expect((await call(env, "GET", "/v1/flow/logs", { token })).status).toBe(403);
    }
    const governor = await tokenFor("governor");
    expect((await call(env, "GET", "/v1/governance/audit", { token: governor })).status).toBe(200);
    expect((await call(env, "GET", "/v1/flow/logs", { token: governor })).status).toBe(200);
  });

  it("authz: an expired token is rejected on every protected route", async () => {
    const env = makeEnv();
    const expired = await tokenFor("governor", -60);
    expect((await call(env, "GET", "/v1/auth/me", { token: expired })).status).toBe(401);
    expect((await call(env, "GET", "/v1/governance/audit", { token: expired })).status).toBe(401);
    expect((await call(env, "GET", "/v1/bootstrap", { token: expired })).status).toBe(401);
  });

  it("authz: a malformed bearer token is a clean 401 that still carries the CORS headers, never a 500", async () => {
    const env = makeEnv();
    const origin = "http://127.0.0.1:3000";
    const garbage = [
      "bogus",
      "bogus.token.value", // three parts, not base64: used to throw from atob() and surface as a 500
      "%%%.%%%.%%%",
      "eyJhbGciOiJIUzI1NiJ9.!!!.sig",
      "bnVsbA.bnVsbA.sig", // header and payload decode to the JSON literal null
      "W10.W10.sig", // header and payload decode to the JSON array []
      "aaaa.bbbb.cccc",
      "a.b",
      "a.b.c.d",
      "..",
      "a..c"
    ];
    for (const token of garbage) {
      for (const path of ["/v1/auth/me", "/v1/bootstrap", "/v1/governance/audit"]) {
        const res = await call(env, "GET", path, { token, headers: { origin } });
        expect(res.status, `${path} with bearer "${token}"`).toBe(401);
        expect(res.response.headers.get("access-control-allow-origin"), `CORS on ${path} with bearer "${token}"`).toBe(origin);
      }
    }
  });
});
