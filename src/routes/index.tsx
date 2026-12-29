import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Award, PlayCircle, ShieldCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/integrations/supabase/client";
import { courseImage, formatCOP } from "@/lib/courses";
import { publishedCoursesQuery } from "@/lib/course-queries";
import { canonical } from "@/lib/seo";
import hero from "@/assets/lorena-procedimiento.webp";

const BENEFITS = [
  [PlayCircle, "Video y teoría", "Lecciones en video con explicación escrita."],
  [ShieldCheck, "Pago seguro", "Paga con Mercado Pago: tarjeta, PSE o Nequi."],
  [Award, "Certificado", "Al completar las lecciones y aprobar el examen, a tu nombre."],
] as const;

export const Route = createFileRoute("/")({
  // Los cursos salen ya escritos en la página, sin esperar al navegador. Si fallan, se piden después.
  loader: async ({ context }) => {
    if (!isSupabaseConfigured()) return null;
    return context.queryClient.fetchQuery(publishedCoursesQuery).catch((error) => {
      console.error("Could not preload courses:", error);
      return null;
    });
  },
  head: () => ({
    meta: [
      { title: "Academia Lorena Bahos · Cursos online de estética facial" },
      {
        name: "description",
        content:
          "Aprende limpieza y cuidado facial profesional con la Mg. Lorena Bahos: cursos en video, material descargable y certificado a tu nombre.",
      },
      { property: "og:title", content: "Academia Lorena Bahos · Cursos de estética" },
      {
        property: "og:description",
        content: "Cursos en video de cuidado facial con certificado al finalizar.",
      },
      { property: "og:url", content: "https://academia.mglorenabahos.com/" },
      { name: "twitter:title", content: "Academia Lorena Bahos · Cursos de estética" },
      {
        name: "twitter:description",
        content: "Cursos en video de cuidado facial con certificado al finalizar.",
      },
    ],
    links: [canonical("/")],
  }),
  component: Index,
});

function Index() {
  const preloaded = Route.useLoaderData();
  const {
    data: courses = [],
    isError,
    isLoading,
  } = useQuery({ ...publishedCoursesQuery, ...(preloaded ? { initialData: preloaded } : {}) });

  return (
    <>
      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-8 lg:min-h-[min(820px,calc(100svh-76px))] lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:px-10 lg:pt-10">
        <div className="hero-in relative z-10 py-8 lg:py-0">
          <p className="eyebrow mb-7 flex items-center gap-3">
            <span className="h-px w-9 shrink-0 bg-gold" /> Academia de estética · Mocoa, Colombia
          </p>
          <h1 className="text-[clamp(3.5rem,7vw,6.8rem)] leading-[0.92] tracking-tight">
            El arte de <br />
            <em className="text-gold">aprender</em>
            <br /> a cuidar.
          </h1>
          <p className="mt-8 max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
            Cursos online de cuidado facial con la experiencia de Lorena. Aprende a tu ritmo y
            recibe tu certificado al finalizar.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <a
              href="#cursos"
              className="group inline-flex items-center gap-3 rounded-full bg-primary px-7 py-4 text-xs uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white"
            >
              Ver cursos <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </a>
            <Link
              to="/mis-cursos"
              className="py-3 text-xs uppercase tracking-[0.12em] text-muted-foreground transition hover:text-gold"
            >
              Mis cursos
            </Link>
          </div>
          <div className="mt-14 flex items-center gap-4 border-t border-border/80 pt-6">
            <span className="font-serif text-3xl italic text-gold">Mg.</span>
            <p className="text-[10px] uppercase leading-5 tracking-[0.16em] text-muted-foreground">
              Lorena Bahos
              <br />
              Especialista en estética integral
            </p>
          </div>
        </div>
        <div
          className="hero-in relative mx-auto w-full max-w-[600px] lg:ml-auto"
          style={{ animationDelay: ".25s" }}
        >
          <div className="absolute -inset-3 rounded-t-[48%] border border-gold/25 sm:-inset-4" />
          <div className="relative overflow-hidden rounded-t-[48%] bg-secondary">
            <img
              src={hero}
              alt="Mg. Lorena Bahos realizando un tratamiento facial"
              fetchPriority="high"
              className="aspect-[0.88] w-full object-cover object-[center_25%] transition-transform duration-700 hover:scale-[1.025]"
            />
          </div>
          <div className="absolute -bottom-5 -left-2 rounded-full border border-border/70 bg-background/95 px-5 py-3 shadow-[var(--shadow-soft)] backdrop-blur sm:-left-10">
            <span className="font-serif text-lg italic">Aprende con propósito</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-10 border-t border-border/80 pt-12 md:grid-cols-3">
          {BENEFITS.map(([Icon, title, text]) => (
            <div key={title} className="flex gap-4">
              <Icon className="mt-1 h-5 w-5 shrink-0 text-gold" />
              <div>
                <h3 className="text-2xl font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="cursos" className="scroll-mt-[76px] bg-sand px-6 py-24 lg:px-10 lg:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 flex flex-col justify-between gap-6 md:mb-20 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Formación online</p>
              <h2 className="mt-4 text-5xl sm:text-7xl">Nuestros cursos</h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted-foreground">
              Lecciones en video, examen final y certificado. Elige por dónde empezar y avanza a tu
              ritmo.
            </p>
          </div>
          {!isSupabaseConfigured() ? (
            <p className="mt-10 rounded-xl border border-border bg-card p-6 text-muted-foreground">
              El catálogo estará disponible cuando se configure la conexión con Supabase.
            </p>
          ) : isLoading ? (
            <p className="mt-10 text-muted-foreground">Cargando cursos…</p>
          ) : isError ? (
            <p
              role="alert"
              className="mt-10 rounded-xl border border-border bg-card p-6 text-muted-foreground"
            >
              No pudimos cargar los cursos. Recarga la página en unos segundos.
            </p>
          ) : courses.length === 0 ? (
            <p className="mt-10 rounded-xl border border-border bg-card p-6 text-center text-muted-foreground">
              Estamos preparando la próxima apertura. Muy pronto encontrarás aquí el curso
              disponible.
            </p>
          ) : (
            <div className="flex flex-wrap justify-center gap-6 lg:gap-8">
              {courses.map((c) => (
                <Link
                  key={c.id}
                  to="/cursos/$slug"
                  params={{ slug: c.slug }}
                  className="group flex w-full flex-col rounded-lg border border-border/60 bg-card p-3 transition duration-500 hover:-translate-y-1 hover:shadow-[var(--shadow-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4rem)/3)]"
                >
                  <div className="overflow-hidden rounded-md">
                    <img
                      src={courseImage(c)}
                      alt=""
                      loading="lazy"
                      width={1024}
                      height={768}
                      className="aspect-[4/3] w-full object-cover transition duration-1000 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col px-4 pb-4 pt-6">
                    <p className="text-[10px] uppercase leading-4 tracking-[0.14em] text-gold">
                      {[c.level, c.duration].filter(Boolean).join(" · ")}
                    </p>
                    <h3 className="mt-2 text-[1.75rem] font-medium leading-tight">{c.title}</h3>
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {c.subtitle}
                    </p>
                    <div className="mt-auto pt-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-5">
                        <p className="font-serif text-3xl font-medium lining-nums">
                          {c.price_cop > 0 ? formatCOP(c.price_cop) : "Gratis"}
                        </p>
                        <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 py-3 text-[10px] uppercase tracking-[0.12em] text-primary-foreground transition group-hover:bg-gold group-hover:text-white">
                          Ver curso <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
