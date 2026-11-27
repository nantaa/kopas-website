import { z } from "zod";

export const localeSchema = z.enum(["id", "en"]);
export const quoteCodeSchema = z.string().regex(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/);
export const slugSchema = z.string().min(1).max(80).regex(/^[a-z0-9-]+$/);

export const paceSchema = z.enum(["rush", "standard", "flexible"]);
export const paymentTermsSchema = z.enum([
  "dp_50_50",
  "dp_30_70",
  "milestone_30_40_30",
  "phased_3x",
  "full_100",
  "monthly",
]);
export const quoteStatusSchema = z.enum(["new", "negotiating", "contacted", "won", "closed"]);
export const negotiationStatusSchema = z.enum([
  "none",
  "requested",
  "counter_sent",
  "accepted",
  "declined",
]);
export const tradeoffCodeSchema = z.string().regex(/^(pace|split|drop|step):[a-z0-9_-]{1,50}$/);

export const quotePayloadSchema = z
  .object({
    packageSlug: slugSchema,
    addonSlugs: z
      .array(slugSchema)
      .max(6)
      .refine((arr) => new Set(arr).size === arr.length, {
        message: "Duplicate add-on slugs are not allowed",
      }),
    rush: z.boolean(),
    pace: paceSchema.optional(),
    paymentTerms: paymentTermsSchema.optional(),
    targetBudget: z.number().int().min(0).max(500_000_000).nullable().optional(),
    targetLaunchDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    tradeoffCodes: z.array(tradeoffCodeSchema).max(6).optional(),
    locale: localeSchema,
    requestId: z.string().uuid(),
    sessionId: z.string().uuid().optional().nullable(),
    website: z.literal("").optional().default(""),
  })
  .strict();

export const quoteNegotiatePatchSchema = z
  .object({
    action: z.enum(["propose", "accept_counter"]),
    pace: paceSchema.optional(),
    paymentTerms: paymentTermsSchema.optional(),
    targetBudget: z.number().int().min(0).max(500_000_000).nullable().optional(),
    targetLaunchDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    tradeoffCodes: z.array(tradeoffCodeSchema).max(6).optional(),
  })
  .strict();

export const eventItemSchema = z.discriminatedUnion("name", [
  z
    .object({
      name: z.literal("page_view"),
      props: z.object({}).strict().default({}),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("package_view"),
      props: z.object({ slug: slugSchema }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("quote_started"),
      props: z.object({ slug: slugSchema }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("addon_toggled"),
      props: z.object({ slug: slugSchema, on: z.boolean() }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("quote_saved"),
      props: z
        .object({
          slug: slugSchema,
          addons_count: z.number().int().min(0).max(6),
          rush: z.boolean(),
          total: z.number().int().min(0),
        })
        .strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("whatsapp_click"),
      props: z
        .object({
          source: z.enum([
            "quote",
            "shared_quote",
            "quote_negotiate",
            "shared_quote_negotiate",
          ]),
        })
        .strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("finder_started"),
      props: z.object({}).strict().default({}),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("finder_completed"),
      props: z.object({ result: slugSchema }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("language_changed"),
      props: z.object({ to: localeSchema }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("negotiation_opened"),
      props: z.object({ slug: slugSchema }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("tradeoff_applied"),
      props: z.object({ slug: slugSchema, kind: z.string().min(1).max(60) }).strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
  z
    .object({
      name: z.literal("quote_negotiated"),
      props: z
        .object({
          slug: slugSchema,
          payment_terms: paymentTermsSchema,
          has_target_budget: z.boolean(),
        })
        .strict(),
      path: z.string().max(200),
      locale: localeSchema,
    })
    .strict(),
]);

export const eventBatchSchema = z
  .object({
    sessionId: z.string().uuid(),
    events: z.array(eventItemSchema).min(1).max(20),
  })
  .strict();

export const adminQuoteUpdateSchema = z
  .object({
    id: z.string().uuid(),
    status: quoteStatusSchema,
    admin_note: z.string().max(1000).nullable().optional(),
    negotiation_status: negotiationStatusSchema.optional(),
    agreed_total: z.number().int().min(0).max(500_000_000).nullable().optional(),
    agreed_days: z.number().int().min(1).max(365).nullable().optional(),
    agreed_payment_terms: paymentTermsSchema.nullable().optional(),
  })
  .strict();

export const adminPackageInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug: slugSchema,
    category_id: z.string().uuid(),
    name_id: z.string().min(2).max(120),
    name_en: z.string().min(2).max(120),
    summary_id: z.string().min(5).max(240),
    summary_en: z.string().min(5).max(240),
    deliverables_id: z.array(z.string().min(1).max(200)).min(1),
    deliverables_en: z.array(z.string().min(1).max(200)).min(1),
    base_price: z.number().int().min(0),
    base_days: z.number().int().min(1),
    is_monthly: z.boolean(),
    rush_allowed: z.boolean(),
    image_path: z.string().max(300).nullable().optional(),
    image_alt_id: z.string().max(240).nullable().optional(),
    image_alt_en: z.string().max(240).nullable().optional(),
    is_active: z.boolean(),
    sort_order: z.number().int().min(0),
    steps: z
      .array(
        z.object({
          step_key: z.enum(["brief", "design", "build", "review", "launch", "onboarding"]),
          label_id: z.string().min(1).max(80),
          label_en: z.string().min(1).max(80),
          days: z.number().int().min(1),
          sort_order: z.number().int().min(1),
        })
      )
      .min(1),
  })
  .refine(
    (data) => data.steps.reduce((acc, s) => acc + s.days, 0) === data.base_days,
    { message: "Timeline steps must sum to base_days", path: ["steps"] }
  );
