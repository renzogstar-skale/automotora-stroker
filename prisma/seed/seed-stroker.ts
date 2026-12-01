import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { db } from "../../src/lib/db";
import { BUSINESS } from "../../src/lib/business";
import { applyInstagramReview } from "./apply-instagram-review";

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// Los 15 códigos de stock oficiales confirmados en reporte_importacion_instagram.md
const OFFICIAL_STOCK_CODES = [
  "STK-DC4NFFPM", // Volkswagen Saveiro 2023 - $10.000.000 (DISPONIBLE)
  "STK-DCKBVVKX", // Porsche Panamera 2018 - $81.990.000 (DISPONIBLE)
  "STK-DEIHI4EG", // Chevrolet Silverado 2023 - $48.990.000 (DISPONIBLE)
  "STK-DFU6Q3IM", // Geely Azkarra 2024 - $13.390.000 (DISPONIBLE)
  "STK-DFPV8SPM", // Honda Fat Cat 1987 - $5.990.000 (DISPONIBLE)
  "STK-DFPVQFNM", // Volkswagen Amarok 2017 - $10.990.000 (DISPONIBLE)
  "STK-DFNAAEDO", // Jeep Wrangler 2016 - $21.590.000 (DISPONIBLE)
  "STK-DFHL4SMP", // Ford Explorer 2019 - $22.900.000 (DISPONIBLE)
  "STK-DFXQA9ZG", // Chery Tiggo 7 Pro 2022 - $11.390.000 (DISPONIBLE)
  "STK-DFC1YDAE", // Peugeot Partner Cargo 2016 - $4.500.000 (VENDIDO)
  "STK-DFCXUHBE", // Triumph Bonneville Bobber 2023 - $11.500.000 (DISPONIBLE)
  "STK-DFCTSRHK", // BMW M4 Competition 2025 - $104.900.000 (RESERVADO)
  "STK-DC14EX4X", // Coleman Lantern Edition 2021 - $25.000.000 (DISPONIBLE)
  "STK-DQNFCCJD", // Can-Am Maverick X3 2020 - $35.990.000 (DISPONIBLE)
  "STK-DQM5T1CK", // Can-Am Renegade 1000 2020 - $18.000.000 (DISPONIBLE)
];

export async function seedOfficialStrokerInventory() {
  console.log("=== SINCRONIZANDO INVENTARIO OFICIAL DE STROKER ===");

  // 1. Asegurar Sucursal Oficial Antofagasta
  let antofagasta = await db.branch.findUnique({ where: { code: "ANF" } });
  if (!antofagasta) {
    antofagasta = await db.branch.create({
      data: {
        code: "ANF",
        name: "Automotora Stroker Antofagasta",
        address: BUSINESS.address,
        comuna: "Antofagasta",
        region: "Antofagasta",
        phone: BUSINESS.phone,
        whatsapp: BUSINESS.whatsapp,
        hours: {
          lunVie: "09:30–19:00",
          sab: "10:00–14:00",
          dom: "Cerrado",
        },
        active: true,
      },
    });
    console.log("Sucursal Antofagasta creada:", antofagasta.id);
  } else {
    console.log("Sucursal Antofagasta ya existe:", antofagasta.id);
  }

  // 2. Cargar datos desde JSON local
  const jsonPath = path.resolve(process.cwd(), "prisma/seed/stroker-inventory.json");
  const postsPath = path.resolve(process.cwd(), "prisma/seed/instagram-posts.json");

  if (!existsSync(jsonPath)) {
    console.warn("No se encontró el archivo de inventario en", jsonPath);
    return 0;
  }

  const allImported = JSON.parse(readFileSync(jsonPath, "utf8"));
  const rawPosts = existsSync(postsPath) ? JSON.parse(readFileSync(postsPath, "utf8")) : [];

  // 3. Registrar publicaciones de Instagram
  for (const post of rawPosts) {
    const existing = await db.instagramImport.findUnique({ where: { postUrl: post.url } });
    if (!existing) {
      await db.instagramImport.create({
        data: {
          postUrl: post.url,
          shortcode: post.url.match(/\/(?:p|reel)\/([A-Za-z0-9_-]+)/)?.[1] || null,
          caption: post.caption || "",
          extractedData: post,
          mediaUrls: post.mediaCandidates || [],
          localPhotos: [],
          status: "APROBADO",
          commercialStatus: post.caption && /vendid/i.test(post.caption) ? "VENDIDO" : "DISPONIBLE",
        },
      });
    } else {
      // Completa solo marca/modelo/versión/año/precio verificados si el registro existente no los tiene
      const data = (existing.extractedData as any) || {};
      if (post.brand && post.model && (!data.brand || !data.model)) {
        await db.instagramImport.update({
          where: { id: existing.id },
          data: { extractedData: { ...data, brand: post.brand, model: post.model, version: post.version ?? data.version, year: post.year ?? data.year, priceCLP: data.priceCLP || post.priceCLP } },
        });
      }
    }
  }

  // 4. Filtrar exclusivamente las 15 unidades confirmadas
  const vehiclesToSeed = allImported.filter((v: any) => OFFICIAL_STOCK_CODES.includes(v.stockCode));
  console.log(`Vehículos a procesar: ${vehiclesToSeed.length}`);

  let count = 0;

  for (const v of vehiclesToSeed) {
    const baseSlug = slugify(`${v.brand} ${v.model} ${v.year}`);
    const slug = `${baseSlug}-${v.stockCode.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const plate = `IG-${v.stockCode.replace("STK-", "").slice(0, 6)}`;

    const vehicleData = {
      slug,
      stockCode: v.stockCode,
      branchId: antofagasta.id,
      brand: v.brand,
      model: v.model,
      version: v.version || "",
      year: v.year || 2022,
      plate,
      km: (v.mileage && v.mileage > 0 && v.mileage < 1000 ? v.mileage * 1000 : v.mileage) || 0,
      transmission: v.transmission || "Automática",
      fuel: v.fuel || "Bencina",
      bodyType: v.bodyType || "SUV",
      color: v.color || "No especificado",
      condition: "USADO" as const,
      ownership: (v.status === "EN_CONSIGNACION" ? "CONSIGNADO" : "PROPIO") as "PROPIO" | "CONSIGNADO",
      status: v.status as any,
      price: v.priceCLP || 0,
      cost: Math.round((v.priceCLP || 0) * 0.85),
      description: v.description || v.headline,
      originalCaption: v.originalCaption,
      features: v.features,
      instagramUrl: v.instagramUrl,
      instagramPublishedAt: v.instagramPublishedAt ? new Date(v.instagramPublishedAt) : new Date(),
      lastVerifiedAt: new Date(),
      source: "INSTAGRAM_OFFICIAL",
      verificationStatus: v.verificationStatus || "VERIFICADO",
      minDownPayment: v.minDownPayment || null,
      published: true,
      featured: (v.status === "DISPONIBLE" && v.priceCLP >= 15000000) || v.brand === "Porsche" || v.brand === "BMW",
      videos: existsSync(path.resolve(process.cwd(), `public/inventory/stroker/${v.stockCode.toLowerCase()}/video.mp4`))
        ? [`/inventory/stroker/${v.stockCode.toLowerCase()}/video.mp4`]
        : Prisma.JsonNull,
    };

    const existing = await db.vehicle.findFirst({
      where: {
        OR: [{ stockCode: v.stockCode }, { instagramUrl: v.instagramUrl }],
      },
    });

    let vehicleId: string;
    if (existing) {
      const updated = await db.vehicle.update({
        where: { id: existing.id },
        data: vehicleData,
      });
      vehicleId = updated.id;
    } else {
      const created = await db.vehicle.create({
        data: vehicleData,
      });
      vehicleId = created.id;
    }

    // Gestionar fotos (máximo y exactamente 2 fotos oficiales por vehículo)
    await db.vehiclePhoto.deleteMany({ where: { vehicleId } });
    const photos = (v.localPhotos || []).slice(0, 2);
    for (let i = 0; i < photos.length; i++) {
      await db.vehiclePhoto.create({
        data: {
          vehicleId,
          url: photos[i],
          order: i,
          isCover: i === 0,
        },
      });
    }

    count++;
    console.log(`[OK] ${v.stockCode} - ${v.brand} ${v.model} (${v.status})`);
  }

  // 3. Eliminar todos los vehículos que no sean de Instagram Oficial
  try {
    await purgeNonInstagramVehicles();
  } catch (err) {
    console.error("Error purging non-IG vehicles:", err);
  }

  // 4. Asegurar configuración de marca oficial en Sistema > Mi Web
  try {
    const webSetting = await db.setting.findUnique({ where: { key: "web" } });
    if (webSetting?.value) {
      const val = webSetting.value as any;
      val.published = {
        ...val.published,
        logoImage: "/brand/stroker-emblem.jpg",
        heroImage: "/brand/stroker-portada.jpg",
      };
      if (val.draft) {
        val.draft.logoImage = "/brand/stroker-emblem.jpg";
        val.draft.heroImage = "/brand/stroker-portada.jpg";
      }
      await db.setting.update({
        where: { key: "web" },
        data: { value: val },
      });
      console.log("Configuración de marca oficial actualizada en Sistema > Mi Web");
    }
  } catch (err) {
    console.error("Error setting brand assets:", err);
  }

  console.log(`=== SINCRONIZACIÓN COMPLETADA: ${count} VEHÍCULOS OFICIALES ===`);
  return count;
}

export async function purgeNonInstagramVehicles() {
  console.log("=== ELIMINANDO VEHÍCULOS QUE NO SON DE INSTAGRAM OFICIAL ===");
  const nonIgVehicles = await db.vehicle.findMany({
    where: {
      source: { not: "INSTAGRAM_OFFICIAL" },
    },
    select: { id: true, stockCode: true, brand: true, model: true },
  });

  if (nonIgVehicles.length === 0) {
    console.log("No hay vehículos no-IG para eliminar.");
    return 0;
  }

  const ids = nonIgVehicles.map((v) => v.id);
  console.log(`Eliminando ${ids.length} vehículos no-IG y sus dependencias...`);

  // 1. Consignaciones
  const consignments = await db.consignment.findMany({
    where: { vehicleId: { in: ids } },
    select: { id: true },
  });
  const consignmentIds = consignments.map((c) => c.id);
  if (consignmentIds.length > 0) {
    const payouts = await db.ownerPayout.findMany({
      where: { consignmentId: { in: consignmentIds } },
      select: { id: true },
    });
    const payoutIds = payouts.map((p) => p.id);
    if (payoutIds.length > 0) {
      await db.movement.updateMany({
        where: { payoutId: { in: payoutIds } },
        data: { payoutId: null },
      });
      await db.ownerPayout.deleteMany({
        where: { id: { in: payoutIds } },
      });
    }
    await db.document.updateMany({
      where: { consignmentId: { in: consignmentIds } },
      data: { consignmentId: null },
    });
    await db.consignment.deleteMany({ where: { id: { in: consignmentIds } } });
  }

  // 2. Ventas
  const sales = await db.sale.findMany({
    where: { vehicleId: { in: ids } },
    select: { id: true },
  });
  const saleIds = sales.map((s) => s.id);
  if (saleIds.length > 0) {
    await db.salesBookEntry.deleteMany({ where: { saleId: { in: saleIds } } });
    await db.saleCommission.deleteMany({ where: { saleId: { in: saleIds } } });

    const salePayments = await db.payment.findMany({
      where: { saleId: { in: saleIds } },
      select: { id: true },
    });
    const salePaymentIds = salePayments.map((p) => p.id);
    if (salePaymentIds.length > 0) {
      await db.movement.deleteMany({ where: { paymentId: { in: salePaymentIds } } });
      await db.payment.deleteMany({ where: { id: { in: salePaymentIds } } });
    }

    await db.movement.updateMany({
      where: { saleId: { in: saleIds } },
      data: { saleId: null },
    });
    await db.document.updateMany({
      where: { saleId: { in: saleIds } },
      data: { saleId: null },
    });
    await db.reservation.updateMany({
      where: { saleId: { in: saleIds } },
      data: { saleId: null },
    });
    await db.sale.deleteMany({ where: { id: { in: saleIds } } });
  }

  // 3. Reservas
  const reservations = await db.reservation.findMany({
    where: { vehicleId: { in: ids } },
    select: { id: true },
  });
  const reservationIds = reservations.map((r) => r.id);
  if (reservationIds.length > 0) {
    const resPayments = await db.payment.findMany({
      where: { reservationId: { in: reservationIds } },
      select: { id: true },
    });
    const resPaymentIds = resPayments.map((p) => p.id);
    if (resPaymentIds.length > 0) {
      await db.movement.deleteMany({ where: { paymentId: { in: resPaymentIds } } });
      await db.payment.deleteMany({ where: { id: { in: resPaymentIds } } });
    }
    await db.document.updateMany({
      where: { reservationId: { in: reservationIds } },
      data: { reservationId: null },
    });
    await db.reservation.deleteMany({ where: { id: { in: reservationIds } } });
  }

  // 4. Desvincular relaciones de Vehicle
  await db.opportunity.updateMany({
    where: { vehicleId: { in: ids } },
    data: { vehicleId: null },
  });
  await db.appointment.updateMany({
    where: { vehicleId: { in: ids } },
    data: { vehicleId: null },
  });
  await db.movement.deleteMany({ where: { vehicleId: { in: ids } } });
  await db.document.deleteMany({ where: { vehicleId: { in: ids } } });
  await db.webEvent.deleteMany({ where: { vehicleId: { in: ids } } });
  await db.socialPost.deleteMany({ where: { vehicleId: { in: ids } } });
  await db.appraisal.deleteMany({ where: { vehicleId: { in: ids } } });
  await db.vehiclePhoto.deleteMany({ where: { vehicleId: { in: ids } } });

  await db.instagramImport.updateMany({
    where: { vehicleId: { in: ids } },
    data: { vehicleId: null },
  });

  // 5. Eliminar finalmente los vehículos no-IG y fotos excedentes (> 2 fotos)
  await db.vehiclePhoto.deleteMany({
    where: { order: { gte: 2 } },
  });

  const deleted = await db.vehicle.deleteMany({
    where: { id: { in: ids } },
  });

  console.log(`=== ELIMINADOS ${deleted.count} VEHÍCULOS NO-IG CON ÉXITO ===`);
  return deleted.count;
}

if (process.argv[1]?.includes("seed-stroker")) {
  seedOfficialStrokerInventory()
    .catch(console.error)
    .finally(() => process.exit(0));
}
