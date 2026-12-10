// src/pages/admin/views/PorQueElegirnos.tsx

import { ArrowUpRight, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

// Imágenes de WELLNESS GYM
import imgDecision from "../../assets/img-wellness/decision.jpg";
import imgMusculacion from "../../assets/img-wellness/musculacion.jpg";
import imgPiscina from "../../assets/img-wellness/piscina.jpg";
import imgSauna from "../../assets/img-wellness/sauna.jpg";

const gymInfo = {
  name: "WELLNESS GYM",
  address:
    "Calle Carlos Davis, entre Calle Belzu y Calle José Pol, Cochabamba - Bolivia",
  mapLink: "https://maps.app.goo.gl/h3RM6UtVPp2T3KSb8",
};

const porQueElegirnos = [
  {
    title: "Zona de Fuerza Total",
    description:
      "Racks, poleas y máquinas profesionales listas para tu mejor marca. No es falta de tiempo… es falta de decisión.",
    image: imgDecision,
    position: "object-bottom",
    // Mosaico: la primera ocupa dos filas en escritorio
    span: "md:col-span-2 md:row-span-2",
  },
  {
    title: "Musculación de Alto Nivel",
    description:
      "Una amplia sala con equipos de última generación y mancuernas para esculpir cada músculo a tu ritmo.",
    image: imgMusculacion,
    position: "object-center",
    span: "md:col-span-2",
  },
  {
    title: "Piscina y Jacuzzi",
    description:
      "Nada, relájate y recupera tus músculos en un espacio lleno de luz y naturaleza. Tu entreno no termina en las pesas.",
    image: imgPiscina,
    position: "object-center",
    span: "",
  },
  {
    title: "Sauna a Vapor",
    description:
      "Elimina toxinas, suelta la tensión y sal renovado. El cierre perfecto para cada sesión de entrenamiento.",
    image: imgSauna,
    position: "object-center",
    span: "",
  },
];

export function PorQueElegirnos() {
  return (
    <section className="py-20 sm:py-28">
      <div className="container mx-auto px-4">
        {/* Encabezado */}
        <div className="mb-10 flex flex-col gap-6 sm:mb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="wl-eyebrow">Instalaciones</p>
            <h2 className="wl-display mt-4 text-5xl font-extrabold sm:text-6xl md:text-7xl">
              ¿Por qué <span className="text-primary">elegirnos?</span>
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
              Instalaciones premium para tu transformación
            </p>
          </div>

          {/* Ubicación */}
          <a
            href={gymInfo.mapLink}
            target="_blank"
            rel="noopener noreferrer"
            className="wl-card group flex max-w-md items-center gap-4 p-4 transition-colors hover:border-primary/40"
          >
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary/15">
              <MapPin className="h-5 w-5 text-primary" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{gymInfo.name}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                {gymInfo.address}
              </span>
            </span>
            <span className="ml-auto flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">
              Ver en Maps
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </a>
        </div>

        {/* Mosaico: en móvil se desliza en horizontal */}
        <div
          role="region"
          aria-label="Instalaciones de Wellness Gym"
          className="wl-scroll-hide -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:auto-rows-[15rem] md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 lg:auto-rows-[17rem]"
        >
          {porQueElegirnos.map((item, index) => (
            <article
              key={item.title}
              className={cn(
                "wl-tile group relative isolate flex w-[80%] flex-shrink-0 snap-start overflow-hidden rounded-[1.25rem] border border-white/[0.08] sm:w-[55%] md:w-auto",
                "aspect-[4/5] md:aspect-auto",
                item.span,
              )}
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className={cn(
                  "absolute inset-0 -z-10 h-full w-full object-cover",
                  item.position,
                )}
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

              <div className="mt-auto p-5 sm:p-6">
                <span className="text-xs font-bold tabular-nums text-primary">
                  0{index + 1}
                </span>
                <h3
                  className={cn(
                    "wl-display mt-1 font-bold text-white",
                    index === 0 ? "text-4xl sm:text-5xl" : "text-3xl",
                  )}
                >
                  {item.title}
                </h3>
                <p
                  className={cn(
                    "mt-2 text-sm leading-relaxed text-white/75",
                    index === 0 ? "max-w-md" : "max-w-sm",
                  )}
                >
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
