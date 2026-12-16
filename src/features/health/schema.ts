import {z} from 'zod';

/** MODEL — kontrak hasil pengecekan backend. Tipe diturunkan dari schema, tidak ditulis ulang. */
export const BackendHealthSchema = z.discriminatedUnion('state', [
  z.object({
    state: z.literal('unconfigured'),
    issues: z.array(z.string()),
  }),
  z.object({
    state: z.literal('up'),
    url: z.string(),
    status: z.number(),
    latencyMs: z.number(),
  }),
  z.object({
    state: z.literal('down'),
    url: z.string(),
    code: z.string(),
    status: z.number().optional(),
    message: z.string(),
    latencyMs: z.number(),
  }),
]);

export type BackendHealth = z.infer<typeof BackendHealthSchema>;
