import { createFileRoute } from "@tanstack/react-router";
import { handleNotification } from "@/lib/mercadopago-webhook.server";

export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  server: { handlers: { POST: ({ request }) => handleNotification(request) } },
});
