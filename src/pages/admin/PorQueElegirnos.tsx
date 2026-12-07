// src/pages/admin/views/PorQueElegirnos.tsx

import { Check, MapPin } from "lucide-react";

// Imágenes de WELLNESS GYM
import imgDecision from "../../assets/img-wellness/decision.jpg";
import imgMusculacion from "../../assets/img-wellness/musculacion.jpg";
import imgPiscina from "../../assets/img-wellness/piscina.jpg";
import imgSauna from "../../assets/img-wellness/sauna.jpg";

export function PorQueElegirnos() {
  const gymInfo = {
    name: "WELLNESS GYM",
    address:
      "Calle Carlos Davis, entre Calle Belzu y Calle José Pol, Cochabamba - Bolivia",
    mapLink: "https://maps.app.goo.gl/h3RM6UtVPp2T3KSb8",
    images: [imgDecision, imgMusculacion, imgPiscina, imgSauna],
  };

  const porQueElegirnos = [
    {
      title: "Zona de Fuerza Total",
      description:
        "Racks, poleas y máquinas profesionales listas para tu mejor marca. No es falta de tiempo… es falta de decisión.",
      position: "object-bottom",
    },
    {
      title: "Musculación de Alto Nivel",
      description:
        "Una amplia sala con equipos de última generación y mancuernas para esculpir cada músculo a tu ritmo.",
      position: "object-center",
    },
    {
      title: "Piscina y Jacuzzi",
      description:
        "Nada, relájate y recupera tus músculos en un espacio lleno de luz y naturaleza. Tu entreno no termina en las pesas.",
      position: "object-center",
    },
    {
      title: "Sauna a Vapor",
      description:
        "Elimina toxinas, suelta la tensión y sal renovado. El cierre perfecto para cada sesión de entrenamiento.",
      position: "object-center",
    },
  ];

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        {/* Encabezado compacto */}
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            ¿Por qué elegirnos?
          </h2>

          <p className="text-muted-foreground max-w-2xl mx-auto">
            Instalaciones premium para tu transformación
          </p>
        </div>

        {/* Info de ubicación compacta */}
        <div className="max-w-2xl mx-auto mb-10 bg-secondary/50 backdrop-blur-sm rounded-xl p-4 border border-border">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <MapPin className="h-4 w-4 text-primary" />
              </div>

              <div className="text-center sm:text-left">
                <h3 className="font-semibold text-sm mb-1">
                  {gymInfo.name}
                </h3>

                <p className="text-muted-foreground text-xs">
                  {gymInfo.address}
                </p>
              </div>
            </div>

            <a
              href={gymInfo.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/80 transition-colors duration-200 text-sm font-medium flex items-center gap-2 whitespace-nowrap"
            >
              <MapPin className="h-5 w-5 text-primary-foreground flex-shrink-0 -mt-0.5" />
              Ver en Maps
            </a>
          </div>
        </div>

        {/* Grid de características */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {porQueElegirnos.map((item, index) => (
            <div
              key={index}
              className="group relative overflow-hidden rounded-lg bg-zinc-900 border border-border hover:border-primary/30 transition-all duration-300"
            >
              {/* Imagen con degradado independiente */}
              <div className="relative aspect-square overflow-hidden">
                <img
                  src={gymInfo.images[index]}
                  alt={item.title}
                  className={`w-full h-full object-cover ${item.position} transition-transform duration-500 group-hover:scale-105`}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                <div className="absolute top-3 right-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 backdrop-blur-sm flex items-center justify-center">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                </div>
              </div>

              {/* Títulos y descripciones con mayor contraste */}
              <div className="p-3 sm:p-4">
                <h3 className="font-bold text-white mb-2 text-sm sm:text-base">
                  {item.title}
                </h3>

                <p className="text-white text-xs sm:text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}