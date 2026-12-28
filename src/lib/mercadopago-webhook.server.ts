import { verifyAndEnroll } from "./mercadopago.server";

// Mercado Pago notifications. We never trust the payload: the payment is
// re-fetched from Mercado Pago with our access token before enrolling.
export async function handleNotification(request: Request) {
  const url = new URL(request.url);
  let id = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  let type = url.searchParams.get("type") ?? url.searchParams.get("topic");
  try {
    const body = (await request.json()) as { type?: string; data?: { id?: string | number } };
    if (body?.data?.id) id = String(body.data.id);
    if (body?.type) type = body.type;
  } catch {
    /* query-only notification */
  }
  if (type === "payment" && id && /^\d{1,30}$/.test(id)) {
    try {
      const result = await verifyAndEnroll(id);
      // A non-2xx answer makes Mercado Pago retry, so a temporary failure never
      // leaves a student who paid without access.
      if (result.status === "error") return new Response("retry", { status: 500 });
    } catch (error) {
      console.error("Mercado Pago notification failed:", error);
      return new Response("retry", { status: 500 });
    }
  }
  return new Response("ok");
}
