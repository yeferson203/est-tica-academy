import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { CertificateSheet } from "@/components/certificate-sheet";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/certificado/$id")({
  head: () => ({
    meta: [
      { title: "Certificado · Academia Lorena Bahos" },
      { name: "description", content: "Certificado de finalización de curso de estética." },
      { property: "og:title", content: "Certificado · Academia Lorena Bahos" },
      { property: "og:description", content: "Certificado verificable de finalización." },
    ],
  }),
  component: CertificatePage,
});

function CertificatePage() {
  const { id } = Route.useParams();
  const { data: cert, isLoading } = useQuery({
    queryKey: ["cert", id],
    queryFn: async () => (await supabase.rpc("get_certificate", { _id: id }).maybeSingle()).data,
  });

  if (isLoading) return <p className="p-16 text-center text-muted-foreground">Cargando…</p>;
  if (!cert) return <p className="p-16 text-center">Certificado no encontrado.</p>;

  const date = new Date(cert.issued_at).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="px-4 py-10 print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-5xl items-center justify-between">
        <Link to="/mis-cursos" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          ← Mis cursos
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[11px] uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white"
        >
          <Printer className="h-4 w-4" /> Descargar PDF
        </button>
      </div>
      <CertificateSheet
        fullName={cert.full_name}
        courseTitle={cert.course_title}
        date={date}
        code={cert.code}
      />
    </div>
  );
}
