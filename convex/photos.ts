import { v } from "convex/values"
import { mutation } from "./_generated/server"
import { requireUser } from "./authHelpers"

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024

/** Krok 1: krátkodobá adresa, na ktorú prehliadač nahrá fotku (POST). */
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    await requireUser(ctx)
    return await ctx.storage.generateUploadUrl()
  },
})

/**
 * Krok 2: vytvorí záznam v denníku s nahranou fotkou.
 *
 * Ak súbor nie je obrázok alebo je väčší ako 15 MB, zmaže ho a vráti null.
 * Zámerne nevyhadzujeme chybu: Convex by pri chybe vrátil späť celú mutáciu
 * vrátane zmazania súboru a ten by ostal v úložisku navždy.
 */
export const createLogWithPhoto = mutation({
  args: {
    storageId: v.id("_storage"),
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
  returns: v.union(v.id("bakeLogs"), v.null()),
  handler: async (ctx, { storageId, ...log }) => {
    await requireUser(ctx)
    const file = await ctx.db.system.get(storageId)
    const isImage = !!file?.contentType?.startsWith("image/")
    const validRating = log.rating >= 1 && log.rating <= 5
    if (!file || !isImage || file.size > MAX_PHOTO_BYTES || !validRating) {
      if (file) await ctx.storage.delete(storageId)
      return null
    }
    return await ctx.db.insert("bakeLogs", {
      ...log,
      notes: log.notes.trim() || "Bez poznámky.",
      photoStorageId: storageId,
      photoContentType: file.contentType,
      photoFileSize: file.size,
    })
  },
})
