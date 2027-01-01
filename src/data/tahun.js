export const MONTHS_PER_YEAR = 12

export const TAHUN_TERSEDIA = [2026, 2027]

// Tarif bulanan default per Tahun IPL.
export const TARIF_BULANAN = {
  2026: 250000,
  2027: 250000,
}

// Override tarif bulanan per rumah, contoh:
// { 'B-7': { 2027: 300000 } }
export const TARIF_KHUSUS = {}

// Rumah yang tidak punya Tagihan pada tahun tertentu.
export const TANPA_TAGIHAN = {
  2026: ['B-1'],
  2027: ['B-1'],
}

export function getAvailableYears() {
  return [...TAHUN_TERSEDIA]
}

export function getCurrentYearWIB(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
  }).formatToParts(now)
  return Number(parts.find((p) => p.type === 'year').value)
}

export function getDefaultYear(now = new Date()) {
  const current = getCurrentYearWIB(now)
  if (TAHUN_TERSEDIA.includes(current)) return current
  return current < TAHUN_TERSEDIA[0]
    ? TAHUN_TERSEDIA[0]
    : TAHUN_TERSEDIA[TAHUN_TERSEDIA.length - 1]
}

function houseKey(blok, nomorRumah) {
  return `${String(blok || '').toUpperCase()}-${String(nomorRumah)}`
}

export function isBilled(year, blok, nomorRumah) {
  const tahun = Number(year)
  if (blok == null || nomorRumah == null) return true
  const excluded = TANPA_TAGIHAN[tahun] || []
  return !excluded.includes(houseKey(blok, nomorRumah))
}

export function getMonthlyIpl(year, blok, nomorRumah) {
  const tahun = Number(year)
  if (blok != null && nomorRumah != null) {
    const override = TARIF_KHUSUS[houseKey(blok, nomorRumah)]
    if (override && override[tahun] != null) return override[tahun]
  }
  return TARIF_BULANAN[tahun] ?? 0
}

export function getAnnualTarget(year, blok, nomorRumah) {
  if (!isBilled(year, blok, nomorRumah)) return 0
  return getMonthlyIpl(year, blok, nomorRumah) * MONTHS_PER_YEAR
}
