// src/pages/admin/Home.tsx
// Landing pública de Wellness Gym
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Facebook,
  Instagram,
  MapPin,
  Menu,
  Phone,
  Scale,
  X,
} from "lucide-react";
import wellnessLogo from "@/assets/wellness-logo-dark.png";
import heroImage from "@/assets/img-wellness/musculacion.jpg";
import { cn } from "@/lib/utils";
import "./landing.css";

import { CalcularIMC } from "./CalcularIMC";
import { Planes } from "./Planes";
import { PorQueElegirnos } from "./PorQueElegirnos";
import { UneteAhora } from "./UneteAhora";
import { Tienda } from "./Tienda";

// ============================================
// Información del gimnasio (una sola fuente)
// ============================================
const CONTACTO = {
  direccion:
    "Calle Carlos Davis, entre Calle Belzu y Calle José Pol, Cochabamba - Bolivia",
  direccionCorta: "Calle Carlos Davis, Cochabamba",
  mapa: "https://maps.app.goo.gl/wr1xfeYdHLAZmWMV8",
  telefono: "77942055",
  whatsapp: "https://wa.me/59177942055",
};

const HORARIOS = [
  {
    dias: "Lunes - Viernes",
    horas: "5:00 AM - 10:00 PM",
    nota: "Acceso completo a todas las áreas",
    numeros: [1, 2, 3, 4, 5],
  },
  {
    dias: "Sábados",
    horas: "8:00 AM - 5:00 PM",
    nota: "Horario especial de fin de semana",
    numeros: [6],
  },
  {
    dias: "Domingos y feriados",
    horas: "9:00 AM - 1:00 PM",
    nota: "Horario especial de domingos y feriados",
    numeros: [0],
  },
];

const REDES = [
  {
    nombre: "Facebook",
    href: "https://www.facebook.com/WellnessGym.bo/",
    icono: <Facebook className="h-[18px] w-[18px]" />,
  },
  {
    nombre: "Instagram",
    href: "https://www.instagram.com/wellnessgym.bo/",
    icono: <Instagram className="h-[18px] w-[18px]" />,
  },
  {
    nombre: "TikTok",
    href: "https://www.tiktok.com/@wellnessgym.cbba",
    icono: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
      </svg>
    ),
  },
];

const SECCIONES = [
  { id: "planes", label: "Planes" },
  { id: "tienda", label: "Tienda" },
  { id: "imc", label: "Calcular IMC" },
  { id: "porque-elegirnos", label: "¿Por qué elegirnos?" },
];

// Día de la semana en Bolivia (0 = domingo)
const diaLaPaz = () => {
  const nombre = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/La_Paz",
    weekday: "short",
  }).format(new Date());
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(nombre);
};

// ============================================
// Aparición suave al entrar en pantalla
// ============================================
function Reveal({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -80px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      id={id}
      ref={ref}
      data-visible={visible}
      className={cn("wl-reveal scroll-mt-20", className)}
    >
      {children}
    </div>
  );
}

export function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activa, setActiva] = useState<string>("");

  const hoy = diaLaPaz();
  const horarioHoy = HORARIOS.find((h) => h.numeros.includes(hoy));

  // Encabezado sólido al bajar
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Marca en el menú la sección que se está viendo
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActiva(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ["unete-ahora", ...SECCIONES.map((s) => s.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  // Bloquea el scroll del fondo con el menú móvil abierto
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const irA = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    setMenuOpen(false);
    if (!element) return;
    const offset = 72; // alto del encabezado fijo
    const top = element.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const irAConsulta = () => {
    irA("unete-ahora");
    window.setTimeout(() => {
      document
        .querySelector<HTMLInputElement>("#consulta-carnet")
        ?.focus({ preventScroll: true });
    }, 450);
  };

  return (
    <div className="wl min-h-screen bg-background text-foreground antialiased">
      {/* ================= ENCABEZADO ================= */}
      <header
        className={cn(
          "wl-header fixed inset-x-0 top-0 z-50 border-b",
          scrolled || menuOpen
            ? "bg-background/85 backdrop-blur-xl border-white/[0.07] shadow-[0_10px_30px_-20px_rgba(0,0,0,0.9)]"
            : "bg-transparent border-transparent",
        )}
      >
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:h-[72px]">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center"
            aria-label="Wellness Gym, ir al inicio"
          >
            <img
              src={wellnessLogo}
              alt="WELLNESS GYM"
              className="h-10 w-auto sm:h-12"
            />
          </button>

          <nav
            className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1 backdrop-blur-md lg:flex"
            aria-label="Secciones"
          >
            {SECCIONES.map((s) => (
              <button
                key={s.id}
                onClick={() => irA(s.id)}
                data-active={activa === s.id}
                className="wl-nav-link flex items-center gap-1.5"
              >
                {s.id === "imc" && <Scale className="h-3.5 w-3.5" />}
                {s.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={irAConsulta}
              className="wl-btn wl-btn-primary hidden !h-10 !px-5 text-sm sm:inline-flex"
            >
              Inscribirse
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] lg:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Menú móvil */}
        {menuOpen && (
          <nav className="wl-mobile-menu h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/[0.07] px-4 pb-8 pt-4 lg:hidden">
            <div className="flex flex-col">
              {[{ id: "unete-ahora", label: "Consultar mi plan" }, ...SECCIONES].map(
                (s, i) => (
                  <button
                    key={s.id}
                    onClick={() => (s.id === "unete-ahora" ? irAConsulta() : irA(s.id))}
                    className="flex items-center justify-between border-b border-white/[0.06] py-4 text-left"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="text-xs tabular-nums text-muted-foreground">
                        0{i + 1}
                      </span>
                      <span className="wl-display text-3xl">{s.label}</span>
                    </span>
                    <ArrowRight className="h-5 w-5 text-primary" />
                  </button>
                ),
              )}
            </div>
            <button
              onClick={irAConsulta}
              className="wl-btn wl-btn-primary mt-6 w-full"
            >
              Inscribirse
              <ArrowRight className="h-4 w-4" />
            </button>
            <div className="mt-6 flex items-center justify-center gap-3">
              {REDES.map((r) => (
                <a
                  key={r.nombre}
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={r.nombre}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-muted-foreground"
                >
                  {r.icono}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* ================= HERO + CONSULTA ================= */}
        <section
          id="unete-ahora"
          className="wl-grain relative isolate overflow-hidden"
        >
          <img
            src={heroImage}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,hsl(0_0%_4%/0.96)_0%,hsl(0_0%_4%/0.82)_45%,hsl(0_0%_4%/0.55)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-background to-transparent" />
          <div className="absolute -left-40 top-1/3 -z-10 h-[28rem] w-[28rem] rounded-full bg-primary/20 blur-[120px]" />

          <div className="container mx-auto grid min-h-[100svh] items-center gap-10 px-4 pb-16 pt-28 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pb-24 lg:pt-32">
            <div className="max-w-2xl">
              <p className="wl-eyebrow wl-rise" style={{ animationDelay: "60ms" }}>
                Cochabamba · Bolivia
              </p>
              <h1
                className="wl-display wl-rise mt-5 text-[clamp(3.4rem,11vw,7.5rem)] font-extrabold"
                style={{ animationDelay: "120ms" }}
              >
                Supera tus
                <br />
                <span className="text-primary">límites</span>
              </h1>
              <p
                className="wl-rise mt-6 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg"
                style={{ animationDelay: "200ms" }}
              >
                Transforma tu cuerpo y conquista tu mejor versión en WELLNESS
                GYM: fuerza, musculación, piscina, jacuzzi y sauna en un solo
                lugar.
              </p>

              <div
                className="wl-rise mt-8 flex flex-wrap gap-3"
                style={{ animationDelay: "260ms" }}
              >
                <button onClick={() => irA("planes")} className="wl-btn wl-btn-primary">
                  Ver planes
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href={CONTACTO.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wl-btn wl-btn-ghost"
                >
                  <Phone className="h-4 w-4" />
                  {CONTACTO.telefono}
                </a>
              </div>

              <div
                className="wl-rise mt-10 flex flex-wrap gap-2"
                style={{ animationDelay: "320ms" }}
              >
                {horarioHoy && (
                  <span className="wl-chip">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    Hoy: {horarioHoy.horas}
                  </span>
                )}
                <a
                  href={CONTACTO.mapa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wl-chip transition-colors hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {CONTACTO.direccionCorta}
                </a>
              </div>
            </div>

            <div className="wl-rise w-full lg:justify-self-end" style={{ animationDelay: "220ms" }}>
              <UneteAhora />
            </div>
          </div>
        </section>

        {/* ================= SECCIONES ================= */}
        <Reveal id="planes">
          <Planes />
        </Reveal>

        <Reveal id="tienda">
          <Tienda />
        </Reveal>

        <Reveal id="imc">
          <CalcularIMC />
        </Reveal>

        <Reveal id="porque-elegirnos">
          <PorQueElegirnos />
        </Reveal>

        {/* ================= LLAMADO FINAL ================= */}
        <section className="container mx-auto px-4 pb-20">
          <div className="wl-grain relative isolate overflow-hidden rounded-[1.75rem] border border-primary/25 bg-[radial-gradient(120%_140%_at_0%_0%,hsl(353_74%_47%/0.35),transparent_55%),linear-gradient(180deg,hsl(0_0%_9%),hsl(0_0%_6%))] px-6 py-12 sm:px-12 sm:py-16">
            <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
              <div>
                <p className="wl-eyebrow">Tu momento es ahora</p>
                <h2 className="wl-display mt-4 text-5xl font-extrabold sm:text-6xl">
                  No es falta de tiempo…
                  <br />
                  <span className="text-primary">es falta de decisión</span>
                </h2>
              </div>
              <button onClick={irAConsulta} className="wl-btn wl-btn-primary shrink-0">
                Inscribirse
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ================= PIE ================= */}
      <footer className="border-t border-white/[0.07] bg-[hsl(0_0%_4%)]">
        <div className="container mx-auto px-4 py-14">
          <div className="grid gap-12 md:grid-cols-[1.1fr_1fr_1.2fr]">
            {/* Marca */}
            <div>
              <img src={wellnessLogo} alt="WELLNESS GYM" className="h-16 w-auto" />
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                Supera tus límites, transforma tu cuerpo y conquista tu mejor
                versión.
              </p>
              <div className="mt-6 flex gap-2">
                {REDES.map((r) => (
                  <a
                    key={r.nombre}
                    href={r.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={r.nombre}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {r.icono}
                  </a>
                ))}
              </div>
            </div>

            {/* Contacto */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                Contacto
              </h4>
              <div className="mt-5 space-y-3">
                <a
                  href={CONTACTO.mapa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex gap-3 rounded-xl p-3 -m-3 transition-colors hover:bg-white/[0.03]"
                >
                  <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
                  <div>
                    <p className="flex items-center gap-1 font-semibold text-foreground">
                      WELLNESS GYM
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {CONTACTO.direccion}
                    </p>
                  </div>
                </a>
                <a
                  href={CONTACTO.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl p-3 -m-3 transition-colors hover:bg-white/[0.03]"
                >
                  <Phone className="h-5 w-5 text-primary" />
                  <span className="font-semibold tabular-nums">{CONTACTO.telefono}</span>
                </a>
              </div>
            </div>

            {/* Horarios */}
            <div>
              <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Horarios
              </h4>
              <ul className="mt-5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-white/[0.02]">
                {HORARIOS.map((h) => {
                  const esHoy = h.numeros.includes(hoy);
                  return (
                    <li key={h.dias} className="flex items-start justify-between gap-4 px-4 py-3.5">
                      <div>
                        <p className="flex items-center gap-2 text-sm font-semibold">
                          {h.dias}
                          {esHoy && (
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                              Hoy
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{h.nota}</p>
                      </div>
                      <span className="whitespace-nowrap text-sm font-bold tabular-nums text-primary">
                        {h.horas}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-8 text-sm text-muted-foreground md:flex-row">
            <p>© 2026 WELLNESS GYM. Todos los derechos reservados.</p>
            <div className="flex gap-6">
              <a href="#" className="transition-colors hover:text-foreground">
                Política de Privacidad
              </a>
              <a href="#" className="transition-colors hover:text-foreground">
                Términos y Condiciones
              </a>
              <a href="#" className="transition-colors hover:text-foreground">
                FAQ
              </a>
            </div>
          </div>
          <p className="mt-6 text-center text-xs font-light text-muted-foreground/70">
            Realizado por SPIDERLABS SYSTEMS S.R.L.
          </p>
        </div>
      </footer>
    </div>
  );
}
