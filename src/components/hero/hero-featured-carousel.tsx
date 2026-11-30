"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, Calendar } from "lucide-react";
import { clp } from "@/lib/format";
import { BUSINESS } from "@/lib/business";
import type { DemoVehicle } from "@/types/hero-demo";

interface HeroFeaturedCarouselProps {
  vehicles: DemoVehicle[];
  featuredVehicle?: DemoVehicle;
  onOpenAppointmentModal: (vehicleId?: string, branchId?: string) => void;
}

/**
 * Filtra y selecciona los vehículos para la vitrina editorial del Hero:
 * - Excluye vehículos vendidos y no verificados.
 * - Prioriza unidades disponibles y destacadas con fotografía real.
 * - Diversifica alternando marcas para dinamismo comercial.
 */
function selectCarouselVehicles(vehicles: DemoVehicle[], initialFeatured?: DemoVehicle): DemoVehicle[] {
  if (!vehicles || vehicles.length === 0) return [];

  const availableWithPhotos = vehicles.filter(
    (v) => v.status === "DISPONIBLE" && v.verificationStatus !== "POR_CONFIRMAR" && v.photos && v.photos.length > 0
  );

  const fallbackAvailable = vehicles.filter(
    (v) => v.status === "DISPONIBLE" && v.verificationStatus !== "POR_CONFIRMAR"
  );

  const pool = availableWithPhotos.length > 0
    ? availableWithPhotos
    : fallbackAvailable.length > 0
      ? fallbackAvailable
      : vehicles.filter((v) => v.status !== "VENDIDO");

  if (pool.length <= 1) return pool;

  const initial =
    (initialFeatured && pool.find((v) => v.id === initialFeatured.id)) ||
    pool.find((v) => v.featured) ||
    pool[0];

  const remaining = pool.filter((v) => v.id !== initial.id);

  remaining.sort((a, b) => {
    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;
    return 0;
  });

  const selected: DemoVehicle[] = [initial];
  const usedIds = new Set<string>([initial.id]);

  while (remaining.length > 0 && selected.length < 6) {
    const lastBrand = selected[selected.length - 1].brand;
    const diffBrandIdx = remaining.findIndex((v) => v.brand !== lastBrand && !usedIds.has(v.id));

    if (diffBrandIdx !== -1) {
      const item = remaining.splice(diffBrandIdx, 1)[0];
      selected.push(item);
      usedIds.add(item.id);
    } else {
      const anyIdx = remaining.findIndex((v) => !usedIds.has(v.id));
      if (anyIdx !== -1) {
        const item = remaining.splice(anyIdx, 1)[0];
        selected.push(item);
        usedIds.add(item.id);
      } else {
        break;
      }
    }
  }

  return selected;
}

export function HeroFeaturedCarousel({
  vehicles,
  featuredVehicle,
  onOpenAppointmentModal,
}: HeroFeaturedCarouselProps) {
  const carouselVehicles = useMemo(
    () => selectCarouselVehicles(vehicles, featuredVehicle),
    [vehicles, featuredVehicle]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [timerKey, setTimerKey] = useState(0);

  const handleNext = useCallback(() => {
    if (carouselVehicles.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % carouselVehicles.length);
    setTimerKey((k) => k + 1);
  }, [carouselVehicles.length]);

  const handlePrev = useCallback(() => {
    if (carouselVehicles.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + carouselVehicles.length) % carouselVehicles.length);
    setTimerKey((k) => k + 1);
  }, [carouselVehicles.length]);

  const handleSelect = useCallback(
    (idx: number) => {
      if (idx === currentIndex || idx < 0 || idx >= carouselVehicles.length) return;
      setCurrentIndex(idx);
      setTimerKey((k) => k + 1);
    },
    [carouselVehicles.length, currentIndex]
  );

  // Rotación automática suave cada 5 segundos
  useEffect(() => {
    if (isPaused || carouselVehicles.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % carouselVehicles.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isPaused, carouselVehicles.length, timerKey]);

  // Precarga de la siguiente fotografía
  useEffect(() => {
    if (carouselVehicles.length <= 1 || typeof window === "undefined") return;
    const nextIdx = (currentIndex + 1) % carouselVehicles.length;
    const url = carouselVehicles[nextIdx]?.photos?.[0]?.url;
    if (url) {
      const img = new window.Image();
      img.src = url;
    }
  }, [currentIndex, carouselVehicles]);

  // Soporte de deslizamiento táctil en dispositivos móviles
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null && touchStartY.current !== null) {
      const deltaX = e.changedTouches[0].clientX - touchStartX.current;
      const deltaY = e.changedTouches[0].clientY - touchStartY.current;

      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        if (deltaX < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
    setIsPaused(false);
  };

  const currentVehicle = carouselVehicles[currentIndex] || carouselVehicles[0];
  if (!currentVehicle) return null;

  const currentPhoto = currentVehicle.photos?.[0]?.url || "/brand/Stroker_4K.webp";
  const formattedIndex = String(currentIndex + 1).padStart(2, "0");
  const formattedTotal = String(carouselVehicles.length).padStart(2, "0");

  return (
    <article
      data-testid="featured-vehicle-card"
      aria-label={`Vehículo destacado: ${currentVehicle.brand} ${currentVehicle.model}`}
      className="group relative rounded-[8px] border border-[#2A2A2A] bg-[#121212] overflow-hidden transition-all duration-300 w-full max-w-md mx-auto lg:max-w-none select-none shadow-2xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Contenedor Fotográfico Cinematográfico */}
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0A0A0A]">
        {/* Fotografía protagonista vinculada estrictamente al vehículo actual */}
        <Link
          key={`photo-${currentVehicle.id}`}
          href={`/autos/${currentVehicle.slug}`}
          className="block relative size-full focus:outline-none"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="carousel-image-link"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentPhoto}
            alt={`${currentVehicle.brand} ${currentVehicle.model}`}
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            draggable={false}
          />
        </Link>

        {/* Degradado inferior fotográfico sutil para fundir la imagen con la tarjeta */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#121212] via-[#121212]/40 to-transparent" />

        {/* Kicker editorial superior sobre la fotografía */}
        <div className="pointer-events-none absolute top-3 inset-x-3 flex items-center justify-between text-[11px] tracking-wider uppercase font-medium">
          <span className="rounded-[4px] border border-[#2A2A2A] bg-[#0A0A0A]/85 px-2.5 py-1 text-[#F5F5F5] backdrop-blur-sm">
            Destacado
          </span>
          <span className="rounded-[4px] border border-[#2A2A2A] bg-[#0A0A0A]/85 px-2 py-1 text-[#A1A1AA] backdrop-blur-sm">
            {currentVehicle.branch?.comuna || BUSINESS.city}
          </span>
        </div>

        {/* Controles de navegación minimalistas integrados en la fotografía */}
        {carouselVehicles.length > 1 && (
          <div className="absolute inset-y-0 inset-x-2.5 flex items-center justify-between pointer-events-none z-10">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlePrev();
              }}
              aria-label="Vehículo anterior"
              data-testid="carousel-prev"
              className="pointer-events-auto grid size-8 place-items-center rounded-full border border-[#2A2A2A] bg-[#0A0A0A]/75 text-[#F5F5F5] hover:bg-[#D60024] hover:border-[#D60024] transition-all duration-200 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleNext();
              }}
              aria-label="Vehículo siguiente"
              data-testid="carousel-next"
              className="pointer-events-auto grid size-8 place-items-center rounded-full border border-[#2A2A2A] bg-[#0A0A0A]/75 text-[#F5F5F5] hover:bg-[#D60024] hover:border-[#D60024] transition-all duration-200 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bloque Editorial de Especificaciones y Precios */}
      <div className="p-4 sm:p-5 pt-2 sm:pt-3">
        {/* Marca, Modelo y Año */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link
              href={`/autos/${currentVehicle.slug}`}
              className="text-lg sm:text-xl font-semibold tracking-tight text-[#F5F5F5] hover:text-[#D60024] transition-colors block truncate"
              title={`${currentVehicle.brand} ${currentVehicle.model}`}
              data-testid="carousel-title-link"
            >
              <span data-testid="carousel-brand-model">
                {currentVehicle.brand} {currentVehicle.model}
              </span>
            </Link>
            <p
              className="text-xs text-[#A1A1AA] font-normal tracking-wide truncate mt-1"
              data-testid="carousel-version-year"
            >
              {currentVehicle.year} · {currentVehicle.km > 0 ? `${currentVehicle.km.toLocaleString("es-CL")} km` : "0 km"} · {currentVehicle.transmission}
            </p>
          </div>

          {/* Precio en pesos chilenos */}
          <div className="text-right shrink-0">
            <p
              className="text-lg sm:text-xl font-semibold text-[#F5F5F5] tabular-nums"
              data-testid="carousel-price"
            >
              {clp(currentVehicle.price)}
            </p>
            <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider block mt-0.5">
              Precio al contado
            </span>
          </div>
        </div>

        {/* Barra de Acciones Comerciales Minimalista */}
        <div className="mt-4 pt-3.5 border-t border-[#2A2A2A] flex items-center justify-between">
          <Link
            href={`/autos/${currentVehicle.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] hover:text-[#D60024] transition-colors group/link"
          >
            <span>Ver vehículo</span>
            <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
          </Link>

          <button
            type="button"
            onClick={() => onOpenAppointmentModal(currentVehicle.id, currentVehicle.branchId)}
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors cursor-pointer"
            data-testid="carousel-appointment-button"
          >
            <Calendar className="size-3.5 text-[#D60024]" />
            <span>Agendar visita</span>
          </button>
        </div>

        {/* Navegación por segmentos finos e indicador numérico editorial */}
        {carouselVehicles.length > 1 && (
          <div className="mt-3.5 pt-2 flex items-center justify-between">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Selector de vehículo protagonista"
              data-testid="carousel-indicators"
            >
              {carouselVehicles.map((v, idx) => (
                <button
                  key={v.id || idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === currentIndex}
                  onClick={() => handleSelect(idx)}
                  aria-label={`Vehículo ${idx + 1}: ${v.brand} ${v.model}`}
                  data-testid={`carousel-dot-${idx}`}
                  className={`h-[2px] rounded-[1px] transition-all duration-300 cursor-pointer ${
                    idx === currentIndex
                      ? "w-7 bg-[#D60024]"
                      : "w-2.5 bg-[#2A2A2A] hover:bg-[#3A3A3A]"
                  }`}
                />
              ))}
            </div>

            <span className="text-[11px] font-mono tracking-widest text-[#A1A1AA]">
              {formattedIndex} / {formattedTotal}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
