import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ upsert: vi.fn(), del: vi.fn(), price: 180000 }));
vi.mock("@/integrations/supabase/client.server", () => {
  const chain = (done: unknown) => {
    const c: Record<string, unknown> = {
      maybeSingle: async () => done,
      then: (ok: (v: unknown) => void) => ok(done),
    };
    c["eq"] = (k: string, v: unknown) => (db.del(k, v), c);
    return c;
  };
  return {
    supabaseAdmin: {
      from: () => ({
        select: () => chain({ data: { price_cop: db.price }, error: null }),
        upsert: async (...a: unknown[]) => (db.upsert(...a), { error: null }),
        delete: () => (db.del("DELETE"), chain({ error: null })),
      }),
    },
  };
});

import { handleNotification } from "./mercadopago-webhook.server";
import { verifyAndEnroll } from "./mercadopago.server";

const fetchMock = vi.fn<typeof fetch>();
const payment = (over = {}, status = 200) =>
  fetchMock.mockResolvedValue(
    new Response(
      JSON.stringify({
        status: "approved",
        external_reference: "user-a:course-1",
        transaction_amount: 180000,
        currency_id: "COP",
        metadata: { price_cop: 180000 },
        ...over,
      }),
      { status },
    ),
  );
const notify = () =>
  handleNotification(new Request("https://a.test/w?type=payment&data.id=55", { method: "POST" }));

describe("payment verification", () => {
  beforeEach(() => {
    vi.stubEnv("MERCADOPAGO_ACCESS_TOKEN", "test-token");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    db.upsert.mockClear();
    db.del.mockClear();
  });

  it("enrolls an approved payment without replacing an existing enrollment", async () => {
    payment();
    expect(await verifyAndEnroll("55", "user-a")).toEqual({
      status: "approved",
      courseId: "course-1",
    });
    expect(db.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "user-a", payment_id: "55", amount: 180000 }),
      { onConflict: "user_id,course_id", ignoreDuplicates: true },
    );
  });

  it.each([
    ["a lower amount", { transaction_amount: 1000 }],
    ["another currency", { currency_id: "USD" }],
    ["no reference", { external_reference: null }],
  ])("rejects %s", async (_name, over) => {
    payment(over);
    expect((await verifyAndEnroll("55")).status).toBe("invalid");
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it("does not reveal or activate someone else's payment", async () => {
    payment();
    expect((await verifyAndEnroll("55", "user-b")).status).toBe("invalid");
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it.each(["refunded", "charged_back"])("withdraws access when %s", async (status) => {
    payment({ status });
    await verifyAndEnroll("55");
    expect(db.del).toHaveBeenCalledWith("DELETE");
    expect(db.del).toHaveBeenCalledWith("payment_id", "55");
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it("asks Mercado Pago to retry on a temporary failure, but not for unknown payments", async () => {
    payment({}, 503);
    expect((await notify()).status).toBe(500);
    payment({}, 404);
    expect((await notify()).status).toBe(200);
  });
});
