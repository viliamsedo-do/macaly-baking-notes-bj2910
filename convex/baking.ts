import { mutation, query, type QueryCtx } from "./_generated/server"
import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server"
import { v } from "convex/values"
import type { Doc } from "./_generated/dataModel"
import { requireUser } from "./authHelpers"

// ---------- RECEPTY ----------

const recipeValidator = v.object({
  _id: v.id("recipes"),
  _creationTime: v.number(),
  name: v.string(),
  flours: v.array(
    v.object({
      value: v.string(),
      pct: v.number(),
      customName: v.optional(v.string()),
      prot: v.optional(v.number()),
    }),
  ),
  yeast: v.string(),
  customYeast: v.optional(v.string()),
  flourWeight: v.number(),
  hydration: v.number(),
  fermentMode: v.string(),
  workTime: v.string(),
  bakeTime: v.string(),
  roomTemp: v.number(),
  leavenName: v.optional(v.string()),
  leavenPct: v.optional(v.number()),
  leavenHydration: v.optional(v.number()),
  mixMethod: v.optional(v.string()),
  honeyGrams: v.optional(v.number()),
  fatGrams: v.optional(v.number()),
  yeastOverrideG: v.optional(v.number()),
  yudaneFlourG: v.optional(v.number()),
  yudaneWaterG: v.optional(v.number()),
})

const flourArg = v.object({
  value: v.string(),
  pct: v.number(),
  customName: v.optional(v.string()),
  prot: v.optional(v.number()),
})

export const listRecipes = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(recipeValidator),
  handler: async (ctx, args) => {
    await requireUser(ctx)
    return ctx.db.query("recipes").withIndex("by_name").order("asc").paginate(args.paginationOpts)
  },
})

export const createRecipe = mutation({
  args: {
    name: v.string(),
    flours: v.array(flourArg),
    yeast: v.string(),
    customYeast: v.optional(v.string()),
    flourWeight: v.number(),
    hydration: v.number(),
    fermentMode: v.string(),
    workTime: v.string(),
    bakeTime: v.string(),
    roomTemp: v.number(),
    leavenName: v.optional(v.string()),
    leavenPct: v.optional(v.number()),
    leavenHydration: v.optional(v.number()),
    mixMethod: v.optional(v.string()),
    honeyGrams: v.optional(v.number()),
    fatGrams: v.optional(v.number()),
    yeastOverrideG: v.optional(v.number()),
    yudaneFlourG: v.optional(v.number()),
    yudaneWaterG: v.optional(v.number()),
  },
  returns: v.id("recipes"),
  handler: async (ctx, args) => {
    await requireUser(ctx)
    const name = args.name.trim()
    if (!name) throw new Error("Názov receptu je povinný")
    return ctx.db.insert("recipes", {
      name,
      flours: args.flours,
      yeast: args.yeast,
      customYeast: args.customYeast,
      flourWeight: args.flourWeight,
      hydration: args.hydration,
      fermentMode: args.fermentMode,
      workTime: args.workTime,
      bakeTime: args.bakeTime,
      roomTemp: args.roomTemp,
      leavenName: args.leavenName,
      leavenPct: args.leavenPct,
      leavenHydration: args.leavenHydration,
      mixMethod: args.mixMethod,
      honeyGrams: args.honeyGrams,
      fatGrams: args.fatGrams,
      yeastOverrideG: args.yeastOverrideG,
      yudaneFlourG: args.yudaneFlourG,
      yudaneWaterG: args.yudaneWaterG,
    })
  },
})

export const deleteRecipe = mutation({
  args: { id: v.id("recipes") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireUser(ctx)
    await ctx.db.delete(id)
    return null
  },
})

// ---------- DENNÍK PEČENIA ----------

const logValidator = v.object({
  _id: v.id("bakeLogs"),
  _creationTime: v.number(),
  flourTotal: v.number(),
  flourDetails: v.string(),
  hydration: v.number(),
  roomTemp: v.number(),
  bakeTime: v.string(),
  workTime: v.string(),
  yeastBrand: v.string(),
  rating: v.number(),
  notes: v.string(),
  photoStorageId: v.optional(v.id("_storage")),
  photoFileId: v.optional(v.string()),
  photoUrl: v.optional(v.string()),
  photoContentType: v.optional(v.string()),
  photoFileSize: v.optional(v.number()),
})

// Fotky v úložisku Convexu nemajú trvalú adresu, preto ju dopočítame pri čítaní.
// Staré záznamy z Macaly majú uložené len photoUrl a tú necháme tak.
async function withPhotoUrl(ctx: QueryCtx, log: Doc<"bakeLogs">) {
  if (!log.photoStorageId) return log
  const url = await ctx.storage.getUrl(log.photoStorageId)
  return { ...log, photoUrl: url ?? undefined }
}

export const listLogs = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(logValidator),
  handler: async (ctx, args) => {
    await requireUser(ctx)
    const result = await ctx.db.query("bakeLogs").order("desc").paginate(args.paginationOpts)
    return {
      ...result,
      page: await Promise.all(result.page.map((log) => withPhotoUrl(ctx, log))),
    }
  },
})

export const createLog = mutation({
  args: {
    flourTotal: v.number(),
    flourDetails: v.string(),
    hydration: v.number(),
    roomTemp: v.number(),
    bakeTime: v.string(),
    workTime: v.string(),
    yeastBrand: v.string(),
    rating: v.number(),
    notes: v.string(),
  },
  returns: v.id("bakeLogs"),
  handler: async (ctx, args) => {
    await requireUser(ctx)
    if (args.rating < 1 || args.rating > 5) {
      throw new Error("Hodnotenie musí být 1 až 5")
    }
    return ctx.db.insert("bakeLogs", {
      flourTotal: args.flourTotal,
      flourDetails: args.flourDetails,
      hydration: args.hydration,
      roomTemp: args.roomTemp,
      bakeTime: args.bakeTime,
      workTime: args.workTime,
      yeastBrand: args.yeastBrand,
      rating: args.rating,
      notes: args.notes.trim() || "Bez poznámky.",
    })
  },
})

export const deleteLog = mutation({
  args: { id: v.id("bakeLogs") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireUser(ctx)
    const log = await ctx.db.get(id)
    if (!log) return null
    if (log.photoStorageId) {
      // Ak by súbor už neexistoval, záznam aj tak zmažeme.
      await ctx.storage.delete(log.photoStorageId).catch(() => undefined)
    }
    await ctx.db.delete(id)
    return null
  },
})
