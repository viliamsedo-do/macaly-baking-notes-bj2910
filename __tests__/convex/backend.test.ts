// @vitest-environment edge-runtime
import { convexTest } from "convex-test"
import { afterEach, describe, expect, it, vi } from "vitest"
import { api } from "../../convex/_generated/api"
import schema from "../../convex/schema"

const modules = import.meta.glob("../../convex/**/*.ts")

const logArgs = {
  flourTotal: 500,
  flourDetails: "Pernerka (100% / 500g)",
  hydration: 70,
  roomTemp: 22,
  bakeTime: "18:00",
  workTime: "07:00",
  yeastBrand: "Fala",
  rating: 4,
  notes: "",
}

const recipeArgs = {
  name: "Chlieb",
  flours: [{ value: "Pernerka", pct: 100 }],
  yeast: "Fala",
  flourWeight: 500,
  hydration: 70,
  fermentMode: "overnight",
  workTime: "07:00",
  bakeTime: "18:00",
  roomTemp: 22,
}

async function setup(email = "pekar@example.com") {
  const t = convexTest(schema, modules)
  const userId = await t.run((ctx) => ctx.db.insert("users", { email }))
  const asUser = t.withIdentity({ subject: `${userId}|session` })
  return { t, asUser }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("bez prihlásenia sa k dátam nedostaneš", () => {
  const page = { paginationOpts: { numItems: 10, cursor: null } }

  it("baking.ts", async () => {
    const { t } = await setup()
    const logId = await t.run((ctx) => ctx.db.insert("bakeLogs", { ...logArgs, notes: "x" }))
    const recipeId = await t.run((ctx) => ctx.db.insert("recipes", recipeArgs))

    await expect(t.query(api.baking.listLogs, page)).rejects.toThrow(/prihlás/)
    await expect(t.query(api.baking.listRecipes, page)).rejects.toThrow(/prihlás/)
    await expect(t.mutation(api.baking.createLog, logArgs)).rejects.toThrow(/prihlás/)
    await expect(t.mutation(api.baking.createRecipe, recipeArgs)).rejects.toThrow(/prihlás/)
    await expect(t.mutation(api.baking.deleteLog, { id: logId })).rejects.toThrow(/prihlás/)
    await expect(t.mutation(api.baking.deleteRecipe, { id: recipeId })).rejects.toThrow(/prihlás/)

    // nič sa nezmazalo
    expect(await t.run((ctx) => ctx.db.get(logId))).not.toBeNull()
    expect(await t.run((ctx) => ctx.db.get(recipeId))).not.toBeNull()
  })

  it("catalog.ts", async () => {
    const { t } = await setup()
    const flourId = await t.run((ctx) => ctx.db.insert("flours", { name: "Múka", protein: 12 }))
    const yeastId = await t.run((ctx) => ctx.db.insert("yeasts", { name: "Fala", type: "fresh" }))
    const fermentId = await t.run((ctx) => ctx.db.insert("ferments", { name: "Kvások", hydration: 100 }))

    const calls = [
      t.query(api.catalog.listFlours, {}),
      t.query(api.catalog.listYeasts, {}),
      t.query(api.catalog.listFerments, {}),
      t.mutation(api.catalog.addFlour, { name: "X", protein: 10 }),
      t.mutation(api.catalog.updateFlour, { id: flourId, name: "X", protein: 10 }),
      t.mutation(api.catalog.deleteFlour, { id: flourId }),
      t.mutation(api.catalog.addYeast, { name: "X", type: "instant" }),
      t.mutation(api.catalog.deleteYeast, { id: yeastId }),
      t.mutation(api.catalog.addFerment, { name: "X", hydration: 100 }),
      t.mutation(api.catalog.deleteFerment, { id: fermentId }),
      t.mutation(api.catalog.seedDefaults, {}),
    ]
    for (const call of calls) await expect(call).rejects.toThrow(/prihlás/)

    expect(await t.run((ctx) => ctx.db.get(flourId))).toMatchObject({ name: "Múka" })
    expect(await t.query(api.catalog.currentLoggedInUser, {})).toBeNull()
  })

  it("photos.ts", async () => {
    const { t } = await setup()
    await expect(t.mutation(api.photos.generateUploadUrl, {})).rejects.toThrow(/prihlás/)
  })
})

describe("prihlásený používateľ", () => {
  it("vytvorí, prečíta a zmaže recept aj záznam", async () => {
    const { asUser } = await setup()
    const page = { paginationOpts: { numItems: 10, cursor: null } }

    const recipeId = await asUser.mutation(api.baking.createRecipe, recipeArgs)
    expect((await asUser.query(api.baking.listRecipes, page)).page).toHaveLength(1)
    await asUser.mutation(api.baking.deleteRecipe, { id: recipeId })

    const logId = await asUser.mutation(api.baking.createLog, logArgs)
    const logs = await asUser.query(api.baking.listLogs, page)
    expect(logs.page[0]).toMatchObject({ _id: logId, notes: "Bez poznámky." })
    await asUser.mutation(api.baking.deleteLog, { id: logId })
    expect((await asUser.query(api.baking.listLogs, page)).page).toHaveLength(0)
  })

  it("naplní číselníky", async () => {
    const { asUser } = await setup()
    const seeded = await asUser.mutation(api.catalog.seedDefaults, {})
    expect(seeded.yeasts).toBeGreaterThan(0)
    expect((await asUser.query(api.catalog.listFerments, {})).length).toBe(3)
  })

  it("ALLOWED_EMAILS pustí len vymenované adresy", async () => {
    vi.stubEnv("ALLOWED_EMAILS", "pekar@example.com, druhy@example.com")
    const allowed = await setup("Pekar@Example.com")
    await expect(allowed.asUser.query(api.catalog.listFlours, {})).resolves.toEqual([])

    const stranger = await setup("cudzi@example.com")
    await expect(stranger.asUser.query(api.catalog.listFlours, {})).rejects.toThrow(/prístup/)
  })
})

describe("fotky v úložisku Convexu", () => {
  const page = { paginationOpts: { numItems: 10, cursor: null } }

  it("uloží záznam s fotkou, vráti jej adresu a pri zmazaní zmaže aj súbor", async () => {
    const { t, asUser } = await setup()
    const storageId = await t.run((ctx) =>
      ctx.storage.store(new Blob([new Uint8Array(1024)], { type: "image/jpeg" })),
    )
    // convex-test na rozdiel od Convexu neukladá typ súboru, doplníme ho
    await t.run((ctx) => ctx.db.patch(storageId as never, { contentType: "image/jpeg" } as never))

    const logId = await asUser.mutation(api.photos.createLogWithPhoto, { storageId, ...logArgs })
    expect(logId).not.toBeNull()
    const [log] = (await asUser.query(api.baking.listLogs, page)).page
    expect(log.photoUrl).toBeTruthy()
    expect(log).toMatchObject({ photoStorageId: storageId, photoFileSize: 1024 })
    await asUser.mutation(api.baking.deleteLog, { id: logId! })
    expect(await t.run((ctx) => ctx.db.system.get(storageId))).toBeNull()
  })

  it("odmietne obrázok nad 15 MB a zmaže ho z úložiska", async () => {
    const { t, asUser } = await setup()
    const storageId = await t.run((ctx) =>
      ctx.storage.store(new Blob([new Uint8Array(15 * 1024 * 1024 + 1)])),
    )
    await t.run((ctx) => ctx.db.patch(storageId as never, { contentType: "image/png" } as never))
    const result = await asUser.mutation(api.photos.createLogWithPhoto, { storageId, ...logArgs })
    expect(result).toBeNull()
    expect(await t.run((ctx) => ctx.db.system.get(storageId))).toBeNull()
  })

  it("odmietne súbor, ktorý nie je obrázok, a zmaže ho z úložiska", async () => {
    const { t, asUser } = await setup()
    const storageId = await t.run((ctx) =>
      ctx.storage.store(new Blob(["nie som obrázok"], { type: "text/plain" })),
    )
    const result = await asUser.mutation(api.photos.createLogWithPhoto, { storageId, ...logArgs })
    expect(result).toBeNull()
    expect(await t.run((ctx) => ctx.db.system.get(storageId))).toBeNull()
    expect((await asUser.query(api.baking.listLogs, page)).page).toHaveLength(0)
  })
})
