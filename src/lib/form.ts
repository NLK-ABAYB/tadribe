import { z } from 'zod'

/** PostgreSQL refuses '' for a date or an id: an empty field must be sent as null. */
export function emptyToNull<T extends object>(data: T): T {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value === '' ? null : value])) as T
}

/** z.coerce.number() alone would turn an empty field into 0. */
export const optionalNumber = z.union([
  z.literal('').transform(() => null),
  z.null(),
  z.undefined().transform(() => null),
  z.coerce.number().min(0),
])
