import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowUpRight, MapPin, Menu, MessageCircle, Phone, X } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo-lorena-bahos.webp";
import { SocialLinks } from "@/components/social-links";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { MAIN_SITE_URL, WHATSAPP_URL } from "@/lib/site";

export const COOKIE_NOTICE_EVENT = "academy:show-cookie-notice";
const COOKIE_NOTICE_STORAGE_KEY = "academy-cookie-notice-seen-v1";

const BUTTON =
  "rounded-full border border-foreground/20 px-5 py-2.5 text-[11px] uppercase tracking-[0.12em] transition hover:border-gold hover:text-gold sm:px-6";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <img
        src={logo}
        alt="Logo Mg. Lorena Bahos"
        width={56}
        height={56}
        className="h-12 w-12 shrink-0 sm:h-14 sm:w-14"
      />
      <span className="text-[11px] font-medium uppercase leading-5 tracking-[0.2em]">
        Lorena Bahos
        <span className="block text-[9px] leading-4 tracking-[0.28em] text-gold">Academia</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useLocation({ select: (l) => l.pathname });
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setMenuOpen(false), [pathname]);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const links = [
    { to: "/", label: "Cursos" },
    ...(user ? [{ to: "/mis-cursos", label: "Mis cursos" }] : []),
    ...(isAdmin ? [{ to: "/admin", label: "Administrar" }] : []),
  ];
  const line =
    "relative py-2 transition hover:text-foreground after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:bg-gold after:transition-transform";
  return (
    <header
      className={`no-print sticky top-0 z-40 border-b transition-colors duration-500 ${scrolled || menuOpen ? "border-border/70 bg-background/90 backdrop-blur-xl" : "border-transparent bg-background"}`}
    >
      <nav
        aria-label="Principal"
        className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-6 lg:px-10"
      >
        <Logo />
        <div className="hidden items-center gap-7 text-[10px] uppercase tracking-[0.14em] text-muted-foreground md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              activeProps={{ className: "text-foreground after:scale-x-100" }}
              inactiveProps={{ className: "after:scale-x-0" }}
              className={line}
            >
              {l.label}
            </Link>
          ))}
          <a href={MAIN_SITE_URL} className={`${line} after:scale-x-0`}>
            Centro de belleza
          </a>
        </div>
        {user ? (
          <button onClick={signOut} className={`${BUTTON} ml-auto md:ml-0`}>
            Salir
          </button>
        ) : (
          <Link to="/auth" className={`${BUTTON} ml-auto md:ml-0`}>
            Ingresar
          </Link>
        )}
        <button
          type="button"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          aria-controls="menu-movil"
          onClick={() => setMenuOpen((open) => !open)}
          className="ml-2 grid h-11 w-11 place-items-center rounded-full text-foreground/80 transition hover:text-gold md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>
      {menuOpen && (
        <div
          id="menu-movil"
          className="absolute inset-x-0 top-full border-t border-border/70 bg-background px-6 pb-6 pt-2 shadow-[var(--shadow-soft)] md:hidden"
        >
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMenuOpen(false)}
              activeOptions={{ exact: l.to === "/" }}
              activeProps={{ className: "text-gold" }}
              className="block border-b border-border/60 py-4 text-xs uppercase tracking-[0.16em]"
            >
              {l.label}
            </Link>
          ))}
          <a href={MAIN_SITE_URL} className="block py-4 text-xs uppercase tracking-[0.16em]">
            Centro de belleza
          </a>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const legal = "underline underline-offset-4 transition-colors hover:text-foreground";
  return (
    <div className="no-print">
      <section className="px-6 py-16 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl border border-gold/30 bg-ink px-8 py-16 text-center text-primary-foreground sm:py-20">
          <p className="eyebrow">Un espacio para aprender</p>
          <h2 className="mx-auto mt-5 max-w-4xl text-balance text-5xl sm:text-7xl">
            Tu camino en la <em className="text-gold">estética</em> empieza aquí.
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-primary-foreground/65">
            ¿Tienes dudas sobre un curso? Escríbeme y te ayudo a elegir por dónde empezar.
          </p>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex items-center gap-3 rounded-full bg-primary-foreground px-8 py-4 text-xs uppercase tracking-[0.12em] text-primary transition hover:bg-gold hover:text-white"
          >
            <MessageCircle className="h-4 w-4" /> Escribir por WhatsApp
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <div className="mx-auto mt-9 flex max-w-4xl flex-col items-center justify-center gap-5 border-t border-white/10 pt-6 text-xs text-primary-foreground/70 sm:flex-row sm:gap-8">
            <p className="flex items-center gap-2 text-center">
              <MapPin className="h-4 w-4 shrink-0 text-gold" />
              Av. San Francisco, enseguida del ICBF · Edificio Fénix, piso 2 · Mocoa, Putumayo
            </p>
            <a
              href="tel:+573237298148"
              className="flex shrink-0 items-center gap-2 py-3 transition hover:text-gold"
            >
              <Phone className="h-4 w-4 text-gold" /> +57 323 729 8148
            </a>
          </div>
        </div>
      </section>
      <footer className="flex flex-col gap-3 border-t px-6 py-8 text-center text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        <SocialLinks className="mb-2" />
        <p>© {new Date().getFullYear()} Mg. Lorena Bahos · Academia y Centro de Belleza Integral</p>
        <p className="text-[9px] opacity-60">Diseñado y desarrollado por Ing. Yeferson Martinez</p>
        <nav
          aria-label="Información legal"
          className="flex flex-wrap justify-center gap-x-6 gap-y-3 py-2 text-[9px] tracking-[0.12em]"
        >
          <Link to="/privacidad" className={legal}>
            Política de Tratamiento de Datos
          </Link>
          <Link to="/cookies" className={legal}>
            Cookies y caché
          </Link>
          <button
            onClick={() => window.dispatchEvent(new Event(COOKIE_NOTICE_EVENT))}
            className={`${legal} uppercase tracking-[0.12em]`}
          >
            Ver aviso de cookies
          </button>
        </nav>
      </footer>
    </div>
  );
}

export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showNotice = () => setVisible(true);
    window.addEventListener(COOKIE_NOTICE_EVENT, showNotice);
    try {
      setVisible(window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY) !== "seen");
    } catch (error) {
      console.error("Could not read cookie notice preference:", error);
      setVisible(true);
    }
    return () => window.removeEventListener(COOKIE_NOTICE_EVENT, showNotice);
  }, []);

  function acknowledgeNotice() {
    try {
      window.localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, "seen");
    } catch (error) {
      console.error("Could not save cookie notice preference:", error);
      toast.error("No pudimos guardar esta preferencia en tu navegador.");
      return;
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside
      aria-label="Aviso de almacenamiento y cookies"
      className="no-print fixed inset-x-4 bottom-4 z-50 mx-auto max-w-3xl border border-gold/30 bg-card p-5 text-card-foreground shadow-[var(--shadow-soft)] md:flex md:items-center md:gap-6"
    >
      <div className="flex-1">
        <p className="font-medium">Almacenamiento esencial</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Usamos almacenamiento del navegador para mantener tu sesión y recordar este aviso. No
          utilizamos analítica ni publicidad.{" "}
          <Link to="/cookies" className="underline underline-offset-4">
            Más información
          </Link>
        </p>
      </div>
      <button
        onClick={acknowledgeNotice}
        className="mt-4 w-full rounded-full bg-primary px-6 py-3 text-xs uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white md:mt-0 md:w-auto"
      >
        Entendido
      </button>
    </aside>
  );
}
