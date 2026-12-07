// src/pages/admin/views/PorQueElegirnos.tsx

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// Imágenes de WELLNESS GYM
import imgDecision from "../../assets/img-wellness/decision.jpg";
import imgMusculacion from "../../assets/img-wellness/musculacion.jpg";
import imgPiscina from "../../assets/img-wellness/piscina.jpg";
import imgSauna from "../../assets/img-wellness/sauna.jpg";

export function PorQueElegirnos() {
  const carouselRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [maxIndex, setMaxIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const gymInfo = {
    name: "WELLNESS GYM",
    address:
      "Calle Carlos Davis, entre Calle Belzu y Calle José Pol, Cochabamba - Bolivia",
    mapLink: "https://maps.app.goo.gl/h3RM6UtVPp2T3KSb8",
    images: [
      imgDecision,
      imgMusculacion,
      imgPiscina,
      imgSauna,
    ],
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

  // Obtener la distancia entre tarjetas
  const getCardStep = () => {
    const carousel = carouselRef.current;

    if (!carousel || carousel.children.length === 0) {
      return 0;
    }

    const firstCard = carousel.children[0] as HTMLElement;
    const styles = window.getComputedStyle(carousel);
    const gap = parseFloat(styles.columnGap) || 0;

    return firstCard.offsetWidth + gap;
  };

  // Actualizar indicadores según el ancho disponible
  useEffect(() => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const updateCarousel = () => {
      const step = getCardStep();

      if (!step) return;

      const maxScroll =
        carousel.scrollWidth - carousel.clientWidth;

      const newMaxIndex = Math.max(
        0,
        Math.round(maxScroll / step)
      );

      setMaxIndex(newMaxIndex);

      setActiveIndex(
        Math.min(
          newMaxIndex,
          Math.max(
            0,
            Math.round(carousel.scrollLeft / step)
          )
        )
      );
    };

    updateCarousel();

    const resizeObserver = new ResizeObserver(
      updateCarousel
    );

    resizeObserver.observe(carousel);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Desplazarse a una posición determinada
  const scrollToIndex = (index: number) => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const step = getCardStep();

    const targetIndex = Math.min(
      maxIndex,
      Math.max(0, index)
    );

    carousel.scrollTo({
      left: targetIndex * step,
      behavior: "smooth",
    });
  };

  // Detectar desplazamiento manual
  const handleScroll = () => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const step = getCardStep();

    if (!step) return;

    const index = Math.round(
      carousel.scrollLeft / step
    );

    setActiveIndex(
      Math.min(maxIndex, Math.max(0, index))
    );
  };

  // Desplazamiento automático
  useEffect(() => {
    if (isPaused || maxIndex === 0) return;

    const interval = window.setInterval(() => {
      const carousel = carouselRef.current;

      if (!carousel) return;

      const firstCard =
        carousel.children[0] as HTMLElement;

      if (!firstCard) return;

      const styles = window.getComputedStyle(carousel);
      const gap = parseFloat(styles.columnGap) || 0;
      const step = firstCard.offsetWidth + gap;

      const nextIndex =
        activeIndex >= maxIndex
          ? 0
          : activeIndex + 1;

      carousel.scrollTo({
        left: nextIndex * step,
        behavior: "smooth",
      });
    }, 4000);

    return () => {
      window.clearInterval(interval);
    };
  }, [activeIndex, maxIndex, isPaused]);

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

        {/* Carrusel de características */}
        <div
          className="relative"
          role="region"
          aria-label="Instalaciones de Wellness Gym"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          onTouchCancel={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              setIsPaused(false);
            }
          }}
        >
          {/* Contenedor de tarjetas sin flechas */}
          <div
            ref={carouselRef}
            onScroll={handleScroll}
            className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth items-stretch [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {porQueElegirnos.map((item, index) => (
              <div
                key={index}
                className="group relative flex flex-col flex-shrink-0 snap-start w-[calc((100%-12px)/2)] sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)] overflow-hidden rounded-lg bg-zinc-900 border border-border hover:border-primary/30 transition-all duration-300"
              >
                {/* Imagen sin iconos superpuestos */}
                <div className="relative aspect-square overflow-hidden">
                  <img
                    src={gymInfo.images[index]}
                    alt={item.title}
                    className={`w-full h-full object-cover ${item.position} transition-transform duration-500 group-hover:scale-105`}
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Títulos y descripciones */}
                <div className="flex-1 p-3 sm:p-4">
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

          {/* Indicadores inferiores del carrusel */}
          {maxIndex > 0 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {Array.from({
                length: maxIndex + 1,
              }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => scrollToIndex(index)}
                  aria-label={`Ir a posición ${index + 1}`}
                  aria-current={
                    activeIndex === index
                      ? "true"
                      : undefined
                  }
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    activeIndex === index
                      ? "w-7 bg-primary"
                      : "w-2.5 bg-muted-foreground/40 hover:bg-primary/60"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}