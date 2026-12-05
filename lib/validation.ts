import { z } from 'zod';

export const MAX_REQUEST_BODY_BYTES = 64 * 1024; // 64 KB
export const DEFAULT_ALERTS_LIMIT = 50;
export const MAX_ALERTS_LIMIT = 200;

const nonEmptyTrimmedString = (fieldName: string, maxLength: number) =>
  z
    .string({
      required_error: `${fieldName} is required`,
      invalid_type_error: `${fieldName} must be a string`,
    })
    .trim()
    .min(1, `${fieldName} must not be empty`)
    .max(maxLength, `${fieldName} must be at most ${maxLength} characters`);

const epochMsSchema = (fieldName: string) =>
  z
    .number({
      required_error: `${fieldName} is required`,
      invalid_type_error: `${fieldName} must be a number`,
    })
    .finite(`${fieldName} must be a finite number`)
    .int(`${fieldName} must be an integer`)
    .positive(`${fieldName} must be a positive Unix epoch timestamp in milliseconds`)
    .refine((val) => Number.isSafeInteger(val), `${fieldName} must be a safe integer`);

/**
 * Zod schema for incoming SOS packets from the HopLink Android internet gateway.
 * Preserves all original civilian sender fields and treats location fields as optional.
 */
export const sosPacketSchema = z.object({
  packetId: nonEmptyTrimmedString('packetId', 128),
  senderNodeId: nonEmptyTrimmedString('senderNodeId', 128),
  senderName: nonEmptyTrimmedString('senderName', 120),
  message: nonEmptyTrimmedString('message', 2000),
  hopCount: z
    .number({
      required_error: 'hopCount is required',
      invalid_type_error: 'hopCount must be a number',
    })
    .finite('hopCount must be a finite number')
    .int('hopCount must be an integer')
    .min(0, 'hopCount must be a non-negative integer')
    .max(1000, 'hopCount must be at most 1000'),
  hopPath: z
    .array(nonEmptyTrimmedString('hopPath entry', 120), {
      required_error: 'hopPath is required',
      invalid_type_error: 'hopPath must be an array of strings',
    })
    .max(1000, 'hopPath must contain at most 1000 entries'),
  gatewayNodeId: nonEmptyTrimmedString('gatewayNodeId', 128),
  gatewayName: nonEmptyTrimmedString('gatewayName', 120),
  createdAtMs: epochMsSchema('createdAtMs'),
  uploadedAtMs: epochMsSchema('uploadedAtMs'),
  latitude: z
    .number({ invalid_type_error: 'latitude must be a number' })
    .finite('latitude must be a finite number')
    .min(-90, 'latitude must be between -90 and 90')
    .max(90, 'latitude must be between -90 and 90')
    .nullable()
    .optional(),
  longitude: z
    .number({ invalid_type_error: 'longitude must be a number' })
    .finite('longitude must be a finite number')
    .min(-180, 'longitude must be between -180 and 180')
    .max(180, 'longitude must be between -180 and 180')
    .nullable()
    .optional(),
  accuracyMeters: z
    .number({ invalid_type_error: 'accuracyMeters must be a number' })
    .finite('accuracyMeters must be a finite number')
    .min(0, 'accuracyMeters must be a non-negative number')
    .nullable()
    .optional(),
});

export type SosPacketInput = z.infer<typeof sosPacketSchema>;

/**
 * Zod schema for GET /api/sos pagination query parameters.
 */
export const getSosQuerySchema = z.object({
  limit: z
    .preprocess(
      (val) => (val === undefined || val === '' ? DEFAULT_ALERTS_LIMIT : Number(val)),
      z
        .number({ invalid_type_error: 'limit must be a number' })
        .int('limit must be an integer')
        .min(1, 'limit must be at least 1')
        .max(MAX_ALERTS_LIMIT, `limit must be at most ${MAX_ALERTS_LIMIT}`)
    )
    .default(DEFAULT_ALERTS_LIMIT),
  offset: z
    .preprocess(
      (val) => (val === undefined || val === '' ? 0 : Number(val)),
      z
        .number({ invalid_type_error: 'offset must be a number' })
        .int('offset must be an integer')
        .min(0, 'offset must be a non-negative integer')
    )
    .default(0),
});

export type GetSosQuery = z.infer<typeof getSosQuerySchema>;
