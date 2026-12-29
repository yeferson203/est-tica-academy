import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/accesos")({
  component: Access,
});

const REVIEW = "review";
const ADMIN = "admin";
const field = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm";

function Access() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [target, setTarget] = useState(REVIEW);
  const [busy, setBusy] = useState(false);
  const { data, error } = useQuery({
    queryKey: ["admin-access"],
    queryFn: async () => {
      const [admins, grants, courses] = await Promise.all([
        supabase.rpc("admin_list"),
        supabase.rpc("admin_access_list"),
        supabase.from("courses").select("id,title,published").order("created_at"),
      ]);
      if (admins.error) throw admins.error;
      if (grants.error) throw grants.error;
      if (courses.error) throw courses.error;
      return { admins: admins.data, grants: grants.data, courses: courses.data };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-access"] });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (
      target === ADMIN &&
      !confirm(
        `¿Hacer administradora a la cuenta ${clean}?\n\nPodrá editar cursos, ver alumnas y pagos, calificar y dar o quitar accesos, también el tuyo.`,
      )
    )
      return;
    setBusy(true);
    const { error: addError } =
      target === ADMIN
        ? await supabase.from("admin_emails").insert({ email: clean })
        : await supabase
            .from("course_access_grants")
            .insert({ email: clean, course_id: target === REVIEW ? null : target });
    setBusy(false);
    if (addError) {
      toast.error(
        addError.code === "23505"
          ? "Ese correo ya tiene este acceso"
          : addError.code === "23514"
            ? "Revisa el correo: no parece válido"
            : addError.message,
      );
      return;
    }
    toast.success(`Listo. ${clean} entrará al iniciar sesión con ese correo.`);
    setEmail("");
    setTarget(REVIEW);
    refresh();
  }

  async function remove(id: string, who: string) {
    if (!confirm(`¿Quitar el acceso de ${who}?`)) return;
    const { error: removeError } = await supabase
      .from("course_access_grants")
      .delete()
      .eq("id", id);
    if (removeError) toast.error(removeError.message);
    refresh();
  }

  async function removeAdmin(who: string) {
    const self = who === user?.email?.toLowerCase();
    if (
      !confirm(
        self
          ? "¿Quitarte a ti el permiso de administración? Ya no podrás volver a entrar a este panel."
          : `¿Quitar a ${who} el permiso de administración?`,
      )
    )
      return;
    const { error: removeError } = await supabase.from("admin_emails").delete().eq("email", who);
    if (removeError)
      toast.error(
        removeError.message.includes("LAST_ADMIN")
          ? "Debe quedar al menos una cuenta administradora que ya haya entrado"
          : removeError.message,
      );
    else if (self) await qc.invalidateQueries({ queryKey: ["is-admin"] });
    refresh();
  }

  if (error)
    return <p className="text-destructive">No se pudieron cargar los accesos: {error.message}</p>;
  if (!data) return <p className="text-muted-foreground">Cargando…</p>;

  return (
    <div>
      <h2 className="text-3xl">Dar acceso por correo</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Escribe el correo de Google de la persona. No recibe ningún aviso: cuando inicie sesión con
        ese correo, verá los cursos en «Mis cursos» sin pagar.
      </p>
      <form
        onSubmit={add}
        className="mt-6 grid items-end gap-4 border border-border bg-card p-6 md:grid-cols-[1fr_1fr_auto]"
      >
        <label className="block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
            Correo
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@gmail.com"
            className={field}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
            Qué puede ver
          </span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className={field}>
            <option value={REVIEW}>Revisar todos los cursos (también borradores)</option>
            <option value={ADMIN}>Administradora: control total de la academia</option>
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>
                Alumna de: {c.title}
                {c.published ? "" : " (borrador)"}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={busy}
          className="rounded-full bg-primary px-6 py-3 text-[11px] uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white disabled:opacity-60"
        >
          Dar acceso
        </button>
      </form>

      <h3 className="mt-10 text-2xl">Administran la academia</h3>
      <ul className="mt-4 divide-y divide-border border border-border bg-card">
        {data.admins.map((a) => (
          <li key={a.email} className="flex items-center gap-4 px-6 py-4">
            <p className="min-w-0 flex-1 break-all">{a.email}</p>
            <span className={`text-xs ${a.joined ? "text-gold" : "text-muted-foreground"}`}>
              {a.joined ? "Ya tiene cuenta" : "Aún no ingresa"}
            </span>
            <button
              onClick={() => removeAdmin(a.email)}
              aria-label={`Quitar administración de ${a.email}`}
              className="p-2 text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      <h3 className="mt-10 text-2xl">Revisan o estudian sin pagar</h3>
      <ul className="mt-4 divide-y divide-border border border-border bg-card">
        {data.grants.length === 0 && (
          <li className="p-6 text-sm text-muted-foreground">Aún no has dado acceso a nadie.</li>
        )}
        {data.grants.map((g) => (
          <li key={g.id} className="flex items-center gap-4 px-6 py-4">
            <div className="min-w-0 flex-1">
              <p className="break-all">{g.email}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {g.course_id
                  ? `Alumna de: ${data.courses.find((c) => c.id === g.course_id)?.title ?? "—"}`
                  : "Revisa todos los cursos"}
              </p>
            </div>
            <span className={`text-xs ${g.joined ? "text-gold" : "text-muted-foreground"}`}>
              {g.joined ? "Ya tiene cuenta" : "Aún no ingresa"}
            </span>
            <button
              onClick={() => remove(g.id, g.email)}
              aria-label={`Quitar acceso de ${g.email}`}
              className="p-2 text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
