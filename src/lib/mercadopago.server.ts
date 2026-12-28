const MP_API = "https://api.mercadopago.com";

function token() {
  const t = process.env["MERCADOPAGO_ACCESS_TOKEN"];
  if (!t) throw new Error("Los pagos aún no están configurados (falta el token de Mercado Pago).");
  return t;
}

export async function createPreference(input: {
  courseId: string;
  title: string;
  price: number;
  userId: string;
  courseSlug: string;
  origin: string;
}) {
  const isSecureOrigin = new URL(input.origin).protocol === "https:";
  const courseUrl = `${input.origin}/cursos/${encodeURIComponent(input.courseSlug)}`;
  const res = await fetch(`${MP_API}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [
        {
          id: input.courseId,
          title: input.title,
          quantity: 1,
          unit_price: input.price,
          currency_id: "COP",
        },
      ],
      // No payer email: pre-filling the student's real email locks the checkout to it, which
      // hides the "pay with a Mercado Pago account" option (and breaks test-user purchases).
      external_reference: `${input.userId}:${input.courseId}`,
      // Price agreed at checkout; compared with what was actually paid before giving access.
      metadata: { price_cop: input.price },
      back_urls: {
        success: courseUrl,
        failure: courseUrl,
        pending: courseUrl,
      },
      ...(isSecureOrigin ? { auto_return: "approved" } : {}),
      notification_url: `${input.origin}/api/public/mercadopago-webhook`,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Mercado Pago preference failed [${res.status}]: ${body}`);
    throw new Error(`Mercado Pago respondió con error (${res.status}).`);
  }
  const data = (await res.json()) as { init_point: string; sandbox_init_point?: string };
  return data.init_point;
}

const REVOKED_STATUSES = ["refunded", "charged_back"];

/**
 * Fetches the payment from Mercado Pago (source of truth) and enrolls the user if approved.
 * "error" is a temporary failure worth retrying; "invalid" is a payment we will never accept.
 */
export async function verifyAndEnroll(paymentId: string, expectedUserId?: string) {
  const res = await fetch(`${MP_API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token()}` },
  });
  if (res.status === 404) return { status: "invalid" as const };
  if (!res.ok) {
    const body = await res.text();
    console.error(`Mercado Pago payment lookup failed [${res.status}]: ${body}`);
    return { status: "error" as const };
  }
  const p = (await res.json()) as {
    status: string;
    external_reference?: string | null;
    transaction_amount?: number;
    currency_id?: string;
    metadata?: { price_cop?: number | string } | null;
  };
  const [userId, courseId] = (p.external_reference ?? "").split(":");
  if (!userId || !courseId) return { status: "invalid" as const };
  // Students can only look up their own payments.
  if (expectedUserId && userId !== expectedUserId) return { status: "invalid" as const };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  if (REVOKED_STATUSES.includes(p.status)) {
    // Only the enrollment created by this very payment is withdrawn.
    const { error } = await supabaseAdmin
      .from("enrollments")
      .delete()
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .eq("payment_id", String(paymentId));
    if (error) {
      console.error(error);
      return { status: "error" as const };
    }
    return { status: p.status };
  }
  if (p.status !== "approved") return { status: p.status };

  const { data: course, error: courseError } = await supabaseAdmin
    .from("courses")
    .select("price_cop")
    .eq("id", courseId)
    .maybeSingle();
  if (courseError) {
    console.error(courseError);
    return { status: "error" as const };
  }
  const expected = Number(p.metadata?.price_cop ?? course?.price_cop);
  const paid = p.transaction_amount ?? 0;
  if (!course || p.currency_id !== "COP" || !(expected > 0) || paid < expected) {
    console.error(
      `Mercado Pago payment ${paymentId} rejected: paid ${paid} ${p.currency_id}, expected ${expected} COP`,
    );
    return { status: "invalid" as const };
  }

  // Repeated notifications (or a duplicate purchase) must not replace the original payment.
  const { error } = await supabaseAdmin.from("enrollments").upsert(
    {
      user_id: userId,
      course_id: courseId,
      payment_id: String(paymentId),
      amount: Math.round(paid),
    },
    { onConflict: "user_id,course_id", ignoreDuplicates: true },
  );
  if (error) {
    console.error(error);
    return { status: "error" as const };
  }
  return { status: "approved" as const, courseId };
}
