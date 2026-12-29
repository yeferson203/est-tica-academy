import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { practiceQueue } from "@/lib/practice.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administración · Academia Lorena Bahos" },
      { name: "description", content: "Gestiona cursos, lecciones, exámenes y alumnas." },
      { property: "og:title", content: "Administración" },
      { property: "og:description", content: "Panel de la academia." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { isAdmin, user } = useAuth();
  const loadQueue = useServerFn(practiceQueue);
  const { data: queue } = useQuery({
    queryKey: ["practice-queue"],
    enabled: isAdmin,
    queryFn: () => loadQueue(),
  });
  if (!user) return null;
  if (!isAdmin)
    return (
      <p className="p-16 text-center text-muted-foreground">
        No tienes permisos de administración.
      </p>
    );
  const l = "rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.12em] hover:bg-accent";
  return (
    <div className="mx-auto max-w-7xl px-6 lg:px-10 py-10">
      <p className="eyebrow">Panel</p>
      <h1 className="mt-2 text-5xl">Administración</h1>
      <nav className="mt-6 flex flex-wrap gap-2 border-b border-border pb-4">
        <Link
          to="/admin"
          activeOptions={{ exact: true }}
          activeProps={{ className: "bg-accent" }}
          className={l}
        >
          Cursos
        </Link>
        <Link to="/admin/alumnas" activeProps={{ className: "bg-accent" }} className={l}>
          Alumnas
        </Link>
        <Link to="/admin/practicas" activeProps={{ className: "bg-accent" }} className={l}>
          Prácticas{queue?.pending.length ? ` (${queue.pending.length})` : ""}
        </Link>
        <Link to="/admin/accesos" activeProps={{ className: "bg-accent" }} className={l}>
          Accesos
        </Link>
      </nav>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}
