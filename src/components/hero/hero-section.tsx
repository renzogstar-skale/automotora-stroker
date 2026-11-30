"use client";

import { useMemo } from "react";
import { Search, FilterX, Calendar, ArrowRight, ChevronDown } from "lucide-react";
import type { DemoVehicle, DemoBranch, HeroFilterState } from "@/types/hero-demo";
import { HeroFeaturedCarousel } from "./hero-featured-carousel";

interface HeroSectionProps {
  vehicles: DemoVehicle[];
  branches: DemoBranch[];
  filters: HeroFilterState;
  onFilterChange: (newFilters: HeroFilterState) => void;
  onSearchSubmit: () => void;
  onResetFilters: () => void;
  onOpenAppointmentModal: (vehicleId?: string, branchId?: string) => void;
  featuredVehicle?: DemoVehicle;
  title: string;
  subtitle: string;
  heroImage?: string;
}

export function HeroSection({
  heroImage,
  vehicles,
  filters,
  onFilterChange,
  onSearchSubmit,
  onResetFilters,
  onOpenAppointmentModal,
  featuredVehicle,
}: HeroSectionProps) {
  // Extraer listas reales del inventario oficial
  const availableTypes = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.bodyType).filter(Boolean))).sort(),
    [vehicles]
  );
  const availableBrands = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.brand))).sort(),
    [vehicles]
  );
  const availableYears = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.year))).sort((a, b) => b - a),
    [vehicles]
  );
  const availableTransmissions = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.transmission).filter(Boolean))).sort(),
    [vehicles]
  );

  // Tratamiento fotográfico Showroom Stroker Antofagasta
  const activeHeroImage =
    heroImage && heroImage !== "/brand/stroker-portada.jpg"
      ? heroImage
      : "/brand/Stroker_4K.webp";
  const isDefaultShowroom =
    activeHeroImage === "/brand/Stroker_4K.webp" ||
    activeHeroImage === "/brand/Stroker_4K.jpg";

  // Rangos de precios estándar chilenos en CLP
  const priceMaxOptions = [
    { label: "Cualquier precio", value: "" },
    { label: "Hasta $10.000.000", value: "10000000" },
    { label: "Hasta $15.000.000", value: "15000000" },
    { label: "Hasta $25.000.000", value: "25000000" },
    { label: "Hasta $35.000.000", value: "35000000" },
    { label: "Hasta $50.000.000", value: "50000000" },
    { label: "Hasta $120.000.000", value: "120000000" },
  ];

  // Cálculo en tiempo real de vehículos coincidentes con el inventario real
  const matchingCount = useMemo(() => {
    return vehicles.filter((v) => {
      if (filters.tipo && v.bodyType.toLowerCase() !== filters.tipo.toLowerCase()) return false;
      if (filters.marca && v.brand !== filters.marca) return false;
      if (filters.modelo && !v.model.toLowerCase().includes(filters.modelo.toLowerCase())) return false;
      if (filters.sucursal && v.branchId !== filters.sucursal) return false;
      if (filters.anio && v.year !== parseInt(filters.anio, 10)) return false;
      if (filters.transmision && v.transmission.toLowerCase() !== filters.transmision.toLowerCase()) return false;
      if (filters.combustible && v.fuel.toLowerCase() !== filters.combustible.toLowerCase()) return false;
      if (filters.precioMin && v.price < parseInt(filters.precioMin, 10)) return false;
      if (filters.precioMax && v.price > parseInt(filters.precioMax, 10)) return false;
      if (filters.kmMax && v.km > parseInt(filters.kmMax, 10)) return false;
      return true;
    }).length;
  }, [vehicles, filters]);

  const handleFieldChange = (field: keyof HeroFilterState, value: string) => {
    onFilterChange({
      ...filters,
      [field]: value,
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  const scrollToCatalog = () => {
    const el = document.getElementById("vitrina");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const hasActiveFilters = Boolean(
    filters.tipo ||
      filters.marca ||
      filters.precioMax ||
      filters.anio ||
      filters.transmision ||
      filters.precioMin ||
      filters.kmMax
  );

  return (
    <section className="relative isolate overflow-hidden bg-[#0A0A0A] text-[#F5F5F5] min-h-[680px] lg:min-h-[760px] flex flex-col justify-between">
      {/* Fondo fotográfico real Showroom Antofagasta con tratamiento cinematográfico */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
        {isDefaultShowroom ? (
          <picture className="absolute inset-0 size-full">
            <source srcSet="/brand/Stroker_4K.webp" type="image/webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/Stroker_4K.jpg"
              alt="Showroom Automotora Stroker Antofagasta"
              fetchPriority="high"
              decoding="async"
              className="size-full object-cover object-[48%_55%] sm:object-[50%_center] brightness-[0.93] contrast-[1.06] saturate-[1.02]"
            />
          </picture>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={activeHeroImage}
            alt="Showroom Automotora Stroker Antofagasta"
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover object-[48%_55%] sm:object-[50%_center] brightness-[0.93] contrast-[1.06] saturate-[1.02]"
          />
        )}

        {/* Degradado lateral editorial en escritorio: negro profundo a la izquierda para contraste tipográfico, preservando los autos al centro y derecha */}
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/85 via-42% to-[#0A0A0A]/20" />

        {/* Cobertura en móvil y tablet para legibilidad nítida sin tapar los vehículos */}
        <div className="block lg:hidden absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/95 via-[#0A0A0A]/60 via-40% to-[#0A0A0A]/95" />

        {/* Fundido inferior sutil hacia el fondo de la página */}
        <div className="absolute inset-x-0 bottom-0 h-36 sm:h-44 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/85 to-transparent" />

        {/* Fundido superior limpio para integrar con el navbar */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0A0A0A]/90 to-transparent" />
      </div>

      {/* Contenido principal del Hero */}
      <div className="relative z-10 mx-auto max-w-[1280px] w-full px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-8 flex-1 flex flex-col justify-center">
        {/* Disposición asimétrica editorial: Texto comercial a la izquierda, vitrina a la derecha */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7">
            {/* Kicker editorial sobre el título */}
            <span className="text-[11px] sm:text-xs font-semibold tracking-[0.24em] text-[#A1A1AA] uppercase block mb-3 sm:mb-4">
              AUTOMOTORA STROKER — ANTOFAGASTA
            </span>

            {/* Título principal con eslogan oficial */}
            <h1 className="text-4xl sm:text-5xl lg:text-[58px] xl:text-[64px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#F5F5F5]">
              <span className="block">Special Cars</span>
              <span className="block text-[#A1A1AA] font-normal">for Special People.</span>
            </h1>

            {/* Bajada comercial única y sobria */}
            <p className="mt-4 sm:mt-5 text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-xl font-normal">
              Compra, venta y consignación de vehículos seleccionados.
              <br className="hidden sm:inline" />
              {" "}Desde Antofagasta, para todo Chile.
            </p>

            {/* Únicamente dos botones comerciales de alta precisión */}
            <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              {/* Botón principal: Rojo corporativo sólido, sin degradados ni neón */}
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#D60024] hover:bg-[#B5001E] px-6 sm:px-7 h-11 min-h-[44px] text-xs sm:text-sm font-semibold text-[#F5F5F5] transition-colors duration-200 cursor-pointer"
              >
                <span>Explorar vehículos</span>
                <ArrowRight className="size-4" />
              </button>

              {/* Botón secundario: Neutro/transparente con borde sutil */}
              <button
                type="button"
                onClick={() => onOpenAppointmentModal()}
                className="inline-flex items-center justify-center gap-2 rounded-[6px] border border-[#2A2A2A] bg-transparent hover:bg-[#1C1C1C] hover:border-[#3A3A3A] px-6 sm:px-7 h-11 min-h-[44px] text-xs sm:text-sm font-medium text-[#F5F5F5] transition-colors duration-200 cursor-pointer"
              >
                <Calendar className="size-4 text-[#A1A1AA]" />
                <span>Agendar visita</span>
              </button>
            </div>
          </div>

          {/* Ficha editorial del vehículo protagonista a la derecha */}
          <div className="w-full lg:col-span-5 mt-4 lg:mt-0">
            <HeroFeaturedCarousel
              vehicles={vehicles}
              featuredVehicle={featuredVehicle}
              onOpenAppointmentModal={onOpenAppointmentModal}
            />
          </div>
        </div>

        {/* Buscador de vehículos integrado naturalmente en la base del Hero */}
        <div className="mt-10 sm:mt-14">
          {/* Cabecera del buscador: Título editorial y contador real en vivo */}
          <div className="mb-2.5 flex items-center justify-between px-1">
            <h2 className="text-xs sm:text-sm font-medium tracking-wide text-[#F5F5F5] uppercase">
              Encuentra tu próximo vehículo
            </h2>
            <span className="text-[11px] sm:text-xs text-[#A1A1AA] font-normal">
              <strong className="text-[#F5F5F5] font-semibold">{matchingCount}</strong>{" "}
              {matchingCount === 1 ? "unidad disponible" : "unidades disponibles"}
            </span>
          </div>

          {/* Barra arquitectónica unificada con separadores verticales sutiles */}
          <form
            onSubmit={handleFormSubmit}
            className="rounded-[8px] border border-[#2A2A2A] bg-[#121212] p-1.5 sm:p-2 shadow-2xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#2A2A2A]">
              {/* 1. Tipo de vehículo */}
              <div className="relative px-3 py-2 flex flex-col justify-center">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-[#A1A1AA] block mb-1">
                  Tipo
                </label>
                <div className="relative">
                  <select
                    value={filters.tipo || ""}
                    onChange={(e) => handleFieldChange("tipo", e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-[#F5F5F5] appearance-none focus:outline-none cursor-pointer pr-6 font-normal truncate"
                    aria-label="Filtrar por tipo de vehículo"
                  >
                    <option value="" className="bg-[#1C1C1C] text-[#F5F5F5]">
                      Todos los tipos
                    </option>
                    {availableTypes.map((type) => (
                      <option key={type} value={type} className="bg-[#1C1C1C] text-[#F5F5F5]">
                        {type}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 size-3.5 text-[#A1A1AA]" />
                </div>
              </div>

              {/* 2. Marca */}
              <div className="relative px-3 py-2 flex flex-col justify-center">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-[#A1A1AA] block mb-1">
                  Marca
                </label>
                <div className="relative">
                  <select
                    value={filters.marca}
                    onChange={(e) => handleFieldChange("marca", e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-[#F5F5F5] appearance-none focus:outline-none cursor-pointer pr-6 font-normal truncate"
                    aria-label="Filtrar por marca"
                  >
                    <option value="" className="bg-[#1C1C1C] text-[#F5F5F5]">
                      Todas las marcas
                    </option>
                    {availableBrands.map((b) => (
                      <option key={b} value={b} className="bg-[#1C1C1C] text-[#F5F5F5]">
                        {b}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 size-3.5 text-[#A1A1AA]" />
                </div>
              </div>

              {/* 3. Rango de Precio */}
              <div className="relative px-3 py-2 flex flex-col justify-center">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-[#A1A1AA] block mb-1">
                  Precio máximo
                </label>
                <div className="relative">
                  <select
                    value={filters.precioMax}
                    onChange={(e) => handleFieldChange("precioMax", e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-[#F5F5F5] appearance-none focus:outline-none cursor-pointer pr-6 font-normal truncate"
                    aria-label="Filtrar por precio máximo"
                  >
                    {priceMaxOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#1C1C1C] text-[#F5F5F5]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 size-3.5 text-[#A1A1AA]" />
                </div>
              </div>

              {/* 4. Año */}
              <div className="relative px-3 py-2 flex flex-col justify-center">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-[#A1A1AA] block mb-1">
                  Año
                </label>
                <div className="relative">
                  <select
                    value={filters.anio}
                    onChange={(e) => handleFieldChange("anio", e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-[#F5F5F5] appearance-none focus:outline-none cursor-pointer pr-6 font-normal truncate"
                    aria-label="Filtrar por año"
                  >
                    <option value="" className="bg-[#1C1C1C] text-[#F5F5F5]">
                      Todos los años
                    </option>
                    {availableYears.map((y) => (
                      <option key={y} value={y.toString()} className="bg-[#1C1C1C] text-[#F5F5F5]">
                        {y}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 size-3.5 text-[#A1A1AA]" />
                </div>
              </div>

              {/* 5. Transmisión */}
              <div className="relative px-3 py-2 flex flex-col justify-center">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-[#A1A1AA] block mb-1">
                  Transmisión
                </label>
                <div className="relative">
                  <select
                    value={filters.transmision || ""}
                    onChange={(e) => handleFieldChange("transmision", e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-[#F5F5F5] appearance-none focus:outline-none cursor-pointer pr-6 font-normal truncate"
                    aria-label="Filtrar por transmisión"
                  >
                    <option value="" className="bg-[#1C1C1C] text-[#F5F5F5]">
                      Toda transmisión
                    </option>
                    {availableTransmissions.map((t) => (
                      <option key={t} value={t} className="bg-[#1C1C1C] text-[#F5F5F5]">
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 size-3.5 text-[#A1A1AA]" />
                </div>
              </div>

              {/* Botón Buscar vehículos + Limpiar */}
              <div className="p-1.5 flex items-center gap-1.5">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#D60024] hover:bg-[#B5001E] px-4 h-11 min-h-[44px] text-xs sm:text-sm font-semibold text-[#F5F5F5] transition-colors duration-200 cursor-pointer"
                >
                  <Search className="size-3.5 shrink-0" />
                  <span>Buscar vehículos</span>
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="grid size-11 min-h-[44px] min-w-[44px] place-items-center rounded-[6px] border border-[#2A2A2A] bg-[#1C1C1C] hover:bg-[#2A2A2A] text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors cursor-pointer shrink-0"
                    title="Restablecer filtros"
                    aria-label="Restablecer filtros"
                  >
                    <FilterX className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
