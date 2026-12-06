import { getAuthUserId } from "@convex-dev/auth/server"
import type { Id } from "./_generated/dataModel"
import type { QueryCtx } from "./_generated/server"

/**
 * Vráti ID prihláseného používateľa, inak vyhodí chybu.
 *
 * Ak je v Convexe nastavená premenná ALLOWED_EMAILS (zoznam e-mailov oddelených
 * čiarkou), pustí len tieto adresy. Bez nej stačí byť prihlásený – keďže
 * prihlásiť sa kódom z e-mailu môže ktokoľvek, na verejnom nasadení ju nastav.
 */
export async function requireUser(ctx: QueryCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx)
  if (!userId) throw new Error("Najprv sa prihlás")

  const allowed = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  if (allowed.length > 0) {
    const user = await ctx.db.get(userId)
    const email = user?.email?.toLowerCase()
    if (!email || !allowed.includes(email)) {
      throw new Error("Tento účet nemá prístup")
    }
  }
  return userId
}
