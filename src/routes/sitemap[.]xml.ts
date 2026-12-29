import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { sitemapXml } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { data, error } = await supabase
          .from("courses")
          .select("slug")
          .eq("published", true)
          .order("created_at");
        // Con un error temporal, Google conserva el mapa anterior y vuelve luego.
        if (error) {
          console.error("Could not build the sitemap:", error);
          return new Response("Temporarily unavailable", { status: 503 });
        }
        return new Response(sitemapXml(data.map((c) => c.slug)), {
          headers: { "content-type": "application/xml; charset=utf-8" },
        });
      },
    },
  },
});
