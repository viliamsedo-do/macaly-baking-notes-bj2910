import { Email } from "@convex-dev/auth/providers/Email"

function generateOTP(length: number): string {
  const digits = "0123456789"
  const array = new Uint32Array(length)
  crypto.getRandomValues(array)
  return Array.from(array, (num) => digits[num % digits.length]).join("")
}

/**
 * Prihlasovanie jednorazovým kódom poslaným e-mailom cez Resend (https://resend.com).
 *
 * Potrebné premenné prostredia v Convexe:
 * - AUTH_RESEND_KEY  – API kľúč z Resend
 * - AUTH_EMAIL_FROM  – odosielateľ, napr. "Pekársky denník <prihlasenie@tvoja-domena.sk>"
 * - APP_NAME         – (voliteľné) názov appky v predmete e-mailu
 */
export const ResendOTP = Email({
  id: "resend-otp",
  maxAge: 60 * 15,
  async generateVerificationToken() {
    return generateOTP(6)
  },
  async sendVerificationRequest({ identifier: email, token }) {
    const apiKey = process.env.AUTH_RESEND_KEY
    const from = process.env.AUTH_EMAIL_FROM
    if (!apiKey || !from) {
      throw new Error("Chýba AUTH_RESEND_KEY alebo AUTH_EMAIL_FROM v nastaveniach Convexu")
    }
    const appName = process.env.APP_NAME || "Pekársky denník"

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `${appName}: prihlasovací kód ${token}`,
        text:
          `Tvoj prihlasovací kód je ${token}.\n\n` +
          `Kód platí 15 minút. Ak si o neho nežiadal(a), tento e-mail ignoruj.`,
      }),
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => "")
      throw new Error(`Resend: e-mail sa nepodarilo poslať (${response.status}) ${detail}`)
    }
  },
})
