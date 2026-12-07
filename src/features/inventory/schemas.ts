/**
 * @file Strict Zod runtime schemas for inventory, facilities, medicines, and routes.
 */
import { z } from 'zod';
import { LIMITS } from '../../config/constants';

/**
 * Schema for a healthcare facility node.
 */
export const FacilitySchema = z
  .object({
    id: z.string().trim().min(1).max(40),
    name: z.string().trim().min(1).max(80),
    region: z.string().trim().min(1).max(60),
    coldChainCapable: z.boolean(),
    maxTransferDistanceKm: z.number().finite().min(1).max(2000),
  })
  .strict();

/**
 * Schema for an essential medicine item.
 */
export const MedicineSchema = z
  .object({
    id: z.string().trim().min(1).max(40),
    name: z.string().trim().min(1).max(80),
    unitCostUsd: z.number().finite().min(0).max(100_000),
    coldChainRequired: z.boolean(),
    leadTimeDays: z.number().int().min(1).max(180),
    safetyBufferDays: z.number().int().min(1).max(60),
  })
  .strict();

/**
 * Schema for a facility-medicine inventory record.
 */
export const InventoryRowSchema = z
  .object({
    facilityId: z.string().trim().min(1).max(40),
    medicineId: z.string().trim().min(1).max(40),
    currentStock: z.number().finite().min(0).max(1_000_000),
    dailyConsumptionHistory: z
      .array(z.number().finite().min(0).max(100_000))
      .min(1)
      .max(90),
    daysUntilExpiry: z.number().int().min(1).max(1825),
  })
  .strict();

/**
 * Schema for an inter-facility transport route distance.
 */
export const TransportRouteSchema = z
  .object({
    fromFacilityId: z.string().trim().min(1).max(40),
    toFacilityId: z.string().trim().min(1).max(40),
    distanceKm: z.number().finite().min(1).max(5000),
  })
  .strict();

/**
 * Schema for a complete supply-plan simulation request.
 */
export const SupplyPlanRequestSchema = z
  .object({
    facilities: z.array(FacilitySchema).min(1).max(LIMITS.maxFacilities),
    medicines: z.array(MedicineSchema).min(1).max(LIMITS.maxMedicines),
    inventory: z.array(InventoryRowSchema).min(1).max(LIMITS.maxInventoryRows),
    routes: z.array(TransportRouteSchema).max(LIMITS.maxInventoryRows).optional(),
    notes: z.string().trim().max(400).optional(),
  })
  .strict();

/** Inferred TypeScript type for a healthcare facility. */
export type Facility = z.infer<typeof FacilitySchema>;
/** Inferred TypeScript type for an essential medicine. */
export type Medicine = z.infer<typeof MedicineSchema>;
/** Inferred TypeScript type for a facility-medicine inventory record. */
export type InventoryRow = z.infer<typeof InventoryRowSchema>;
/** Inferred TypeScript type for an inter-facility transport route. */
export type TransportRoute = z.infer<typeof TransportRouteSchema>;
/** Inferred TypeScript type for a supply-plan request payload. */
export type SupplyPlanRequest = z.infer<typeof SupplyPlanRequestSchema>;
