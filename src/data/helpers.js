import validated from './validated.json'
import residents from './residents.json'
import expenses2026 from './expenses/2026.json'
import expenses2027 from './expenses/2027.json'
import {
  MONTHS_PER_YEAR,
  getAvailableYears,
  getDefaultYear,
  getMonthlyIpl,
  getAnnualTarget,
  isBilled,
} from './tahun'

const { lastUpdate, data } = validated

const expensesByYear = {
  2026: expenses2026,
  2027: expenses2027,
}

const EMPTY_EXPENSES = {
  lastUpdate: null,
  rutin: [],
  insidental: [],
  summary: { totalMasuk: 0, totalKeluar: 0, sisaAnggaran: 0 },
}

function getRecordYear(record) {
  const explicit = Number(record.tahunIpl)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  const tsYear = Number(String(record.timestamp || '').slice(0, 4))
  if (!Number.isFinite(tsYear)) return 2026
  return tsYear < 2026 ? 2026 : tsYear
}

function findResident(blok, nomorRumah) {
  const blokUpper = String(blok || '').toUpperCase()
  return residents.find(
    (r) => r.blok === blokUpper && r.nomorRumah === String(nomorRumah)
  )
}

function getRecordsForHouse(blok, nomorRumah, tahun) {
  return data.filter(
    (r) =>
      r.blok === blok &&
      r.nomorRumah === String(nomorRumah) &&
      getRecordYear(r) === Number(tahun)
  )
}

export function getResident(blok, nomorRumah, tahun = getDefaultYear()) {
  const rumah = findResident(blok, nomorRumah)
  if (!rumah) return null

  const records = getRecordsForHouse(rumah.blok, rumah.nomorRumah, tahun)
  const billed = isBilled(tahun, rumah.blok, rumah.nomorRumah)
  const monthlyIpl = getMonthlyIpl(tahun, rumah.blok, rumah.nomorRumah)
  const annualTarget = getAnnualTarget(tahun, rumah.blok, rumah.nomorRumah)
  const totalPaid = records.reduce((sum, r) => sum + r.jumlahPembayaran, 0)
  const isLunas = billed && annualTarget > 0 && totalPaid >= annualTarget
  const monthsPaid =
    billed && monthlyIpl > 0
      ? Math.min(MONTHS_PER_YEAR, Math.floor(totalPaid / monthlyIpl))
      : 0
  const saldoLebih = billed ? Math.max(0, totalPaid - annualTarget) : 0
  const bulanMaju = monthlyIpl > 0 ? Math.floor(saldoLebih / monthlyIpl) : 0

  return {
    tahun: Number(tahun),
    namaPemilik: rumah.namaPemilik,
    blok: rumah.blok,
    nomorRumah: rumah.nomorRumah,
    totalPaid,
    annualTarget,
    monthlyIpl,
    monthsTotal: MONTHS_PER_YEAR,
    monthsPaid,
    isLunas,
    saldoLebih,
    bulanMaju,
    dikecualikan: !billed,
    transactions: records.sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    ),
  }
}

export function getAvailableBlocks() {
  return ['A', 'B', 'C', 'D', 'E', 'F']
}

export function getLastUpdated() {
  return lastUpdate || null
}

export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

export function getAllResidents(tahun = getDefaultYear()) {
  return residents
    .filter((r) => isBilled(tahun, r.blok, r.nomorRumah))
    .map((r) => {
      const records = getRecordsForHouse(r.blok, r.nomorRumah, tahun)
      const monthlyIpl = getMonthlyIpl(tahun, r.blok, r.nomorRumah)
      const annualTarget = getAnnualTarget(tahun, r.blok, r.nomorRumah)
      const totalPaid = records.reduce((sum, d) => sum + d.jumlahPembayaran, 0)
      const completionPct =
        annualTarget > 0
          ? Math.min(100, Math.round((totalPaid / annualTarget) * 100))
          : 0
      return {
        tahun: Number(tahun),
        blok: r.blok,
        nomorRumah: r.nomorRumah,
        namaPemilik: r.namaPemilik,
        totalPaid,
        annualTarget,
        monthlyIpl,
        isLunas: annualTarget > 0 && totalPaid >= annualTarget,
        completionPct,
        monthsPaid:
          monthlyIpl > 0
            ? Math.min(MONTHS_PER_YEAR, Math.floor(totalPaid / monthlyIpl))
            : 0,
      }
    })
}

export function getBlockLeaderboard(tahun = getDefaultYear()) {
  const all = getAllResidents(tahun)
  const blocks = {}
  for (const r of all) {
    if (!blocks[r.blok]) {
      blocks[r.blok] = { total: 0, lunas: 0, sumPaid: 0, target: 0 }
    }
    blocks[r.blok].total++
    blocks[r.blok].target += r.annualTarget
    // Cap kontribusi tiap rumah di target tahunan agar kelebihan bayar satu
    // rumah tidak menutupi rumah lain yang belum bayar dalam ranking blok
    blocks[r.blok].sumPaid += Math.min(r.totalPaid, r.annualTarget)
    if (r.isLunas) blocks[r.blok].lunas++
  }
  return Object.entries(blocks)
    .map(([blok, { total, lunas, sumPaid, target }]) => ({
      blok,
      totalHouses: total,
      lunasCount: lunas,
      sumPaid,
      collectionPct:
        target > 0
          ? Math.min(100, Math.round((sumPaid / target) * 100))
          : 0,
    }))
    .sort(
      (a, b) => b.collectionPct - a.collectionPct || a.blok.localeCompare(b.blok)
    )
}

export function getHouseLeaderboard(blok, tahun = getDefaultYear()) {
  let all = getAllResidents(tahun)
  if (blok) {
    all = all.filter((r) => r.blok === blok)
  }
  return all.sort(
    (a, b) =>
      b.completionPct - a.completionPct ||
      a.blok.localeCompare(b.blok) ||
      Number(a.nomorRumah) - Number(b.nomorRumah)
  )
}

// Bulan berjalan (1–12) menurut WIB untuk Tahun IPL terpilih. Sebelum tahun
// tersebut = 0, sesudahnya = 12, sehingga status "sesuai jadwal" tetap masuk
// akal saat melihat tahun yang sudah lewat atau belum mulai.
export function getCurrentMonthNumber(tahun = getDefaultYear(), now = new Date()) {
  const targetYear = Number(tahun)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now)
  const year = Number(parts.find((p) => p.type === 'year').value)
  const month = Number(parts.find((p) => p.type === 'month').value)
  if (year < targetYear) return 0
  if (year > targetYear) return MONTHS_PER_YEAR
  return month
}

// Status pembayaran satu rumah, relatif terhadap bulan berjalan:
// 'lengkap' (12 bulan), 'sesuai' (sudah sampai bulan berjalan),
// 'belumSesuai' (ada pembayaran tapi di bawah bulan berjalan), 'belum' (belum ada).
export function getHouseStatus(
  resident,
  currentMonth = getCurrentMonthNumber(resident.tahun ?? getDefaultYear())
) {
  if (resident.isLunas) return 'lengkap'
  if (resident.monthsPaid >= currentMonth && resident.monthsPaid > 0) return 'sesuai'
  if (resident.monthsPaid > 0 || resident.totalPaid > 0) return 'belumSesuai'
  return 'belum'
}

// Ringkasan seluruh komplek untuk halaman /leaderboard ("Kondisi IPL").
export function getComplexSummary(tahun = getDefaultYear(), now = new Date()) {
  const currentMonth = getCurrentMonthNumber(tahun, now)
  const all = getAllResidents(tahun)
  const totalTarget = all.reduce((sum, r) => sum + r.annualTarget, 0)
  // Cap per rumah di target tahunan, sama seperti getBlockLeaderboard()
  const totalCollected = all.reduce(
    (sum, r) => sum + Math.min(r.totalPaid, r.annualTarget),
    0
  )
  const counts = { lengkap: 0, sesuai: 0, belumSesuai: 0, belum: 0 }
  for (const r of all) counts[getHouseStatus(r, currentMonth)]++
  return {
    tahun: Number(tahun),
    currentMonth,
    totalHouses: all.length,
    totalCollected,
    totalTarget,
    collectionPct:
      totalTarget > 0 ? Math.round((totalCollected / totalTarget) * 100) : 0,
    expectedPct: Math.round((currentMonth / MONTHS_PER_YEAR) * 100),
    counts,
  }
}

// Rumah dikelompokkan per blok, urut abjad lalu nomor rumah (bukan ranking).
export function getHousesByBlock(tahun = getDefaultYear(), now = new Date()) {
  const currentMonth = getCurrentMonthNumber(tahun, now)
  const all = getAllResidents(tahun)
  return getAvailableBlocks()
    .map((blok) => {
      const houses = all
        .filter((r) => r.blok === blok)
        .sort((a, b) => Number(a.nomorRumah) - Number(b.nomorRumah))
        .map((r) => ({
          ...r,
          monthsPaid: Math.min(MONTHS_PER_YEAR, r.monthsPaid),
          status: getHouseStatus(r, currentMonth),
        }))
      return {
        blok,
        totalHouses: houses.length,
        lengkapCount: houses.filter((h) => h.status === 'lengkap').length,
        houses,
      }
    })
    .filter((b) => b.totalHouses > 0)
}

function formatMonthLabel(h) {
  if (h.monthsPaid > 0) return `${h.monthsPaid} bln`
  return formatRupiah(h.totalPaid)
}

export function generateBroadcastMessage(tahun = getDefaultYear()) {
  const blocks = getBlockLeaderboard(tahun).sort((a, b) => a.blok.localeCompare(b.blok))
  const lastUpdated = getLastUpdated()
  const dateBase = lastUpdated ? new Date(lastUpdated) : new Date()
  const dateStr = dateBase.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })
  const timeStr = dateBase.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })

  let msg = `📊 *Laporan IPL ${tahun}*\n📅 ${dateStr}\n🕐 Data per ${dateStr}, ${timeStr} WIB\n`

  for (const block of blocks) {
    const houses = getHouseLeaderboard(block.blok, tahun)
    const lunas = houses.filter(h => h.isLunas)
    const partial = houses.filter(h => h.totalPaid > 0 && !h.isLunas)
    const unpaid = houses.filter(h => h.totalPaid === 0)

    msg += `\n*Blok ${block.blok} — ${block.collectionPct}%* (${block.lunasCount}/${block.totalHouses} rumah bayar penuh)\n`

    for (const h of lunas) {
      msg += `  ✅ ${h.blok}-${h.nomorRumah} ${h.namaPemilik} — ${formatMonthLabel(h)}\n`
    }

    for (const h of partial) {
      msg += `  🔵 ${h.blok}-${h.nomorRumah} ${h.namaPemilik} — ${formatMonthLabel(h)}\n`
    }

    if (unpaid.length > 0) {
      const unpaidSorted = [...unpaid].sort((a, b) => Number(a.nomorRumah) - Number(b.nomorRumah))
      const unpaidLabels = unpaidSorted.map(h => `${h.blok}-${h.nomorRumah}`)
      // Group into lines of ~5 for readability
      for (let i = 0; i < unpaidLabels.length; i += 5) {
        msg += `  ⬜ ${unpaidLabels.slice(i, i + 5).join(', ')}\n`
      }
    }
  }

  msg += `\n📱 Cek detail → https://ipl-talago.netlify.app`
  return msg
}

export function getAttendanceHouses(blok) {
  let list = residents
  if (blok) list = list.filter((r) => r.blok === blok)
  return [...list].sort(
    (a, b) =>
      a.blok.localeCompare(b.blok) ||
      Number(a.nomorRumah) - Number(b.nomorRumah)
  )
}

export function getResidentName(blok, nomorRumah) {
  const r = residents.find(
    (x) => x.blok === blok && x.nomorRumah === String(nomorRumah)
  )
  return r ? r.namaPemilik : null
}

export function getExpenses(tahun = getDefaultYear()) {
  return expensesByYear[Number(tahun)] || EMPTY_EXPENSES
}

export function getExpenseCategories(tahun = getDefaultYear()) {
  const categories = getExpenses(tahun).insidental
    .map((item) => item.kategori)
    .filter((k) => k && k.trim() !== '')
  return [...new Set(categories)].sort()
}

export function generateExpenseBroadcastMessage(tahun = getDefaultYear()) {
  const expenses = getExpenses(tahun)
  const { summary, rutin, insidental } = expenses
  const lastUpdated = expenses.lastUpdate
  const dateBase = lastUpdated ? new Date(lastUpdated) : new Date()
  const dateStr = dateBase.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })

  let msg = `*Laporan Pengeluaran IPL ${tahun}*\nUpdate: ${dateStr}\n\n`
  msg += `Total Masuk: ${formatRupiah(summary.totalMasuk)}\n`
  msg += `Total Keluar: ${formatRupiah(summary.totalKeluar)}\n`
  msg += `Sisa Anggaran: ${formatRupiah(summary.sisaAnggaran)}\n`

  // Rutin: list each item
  const rutinItems = rutin.filter((item) => item.keluar)
  if (rutinItems.length > 0) {
    msg += `\n*Pengeluaran Rutin:*\n`
    for (const item of rutinItems) {
      msg += `• ${item.keterangan}: ${formatRupiah(item.keluar)}\n`
    }
  }

  // Insidental: aggregate by kategori
  const categoryTotals = {}
  for (const item of insidental) {
    if (item.keluar && item.kategori) {
      categoryTotals[item.kategori] = (categoryTotals[item.kategori] || 0) + item.keluar
    }
  }

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])

  if (sortedCategories.length > 0) {
    msg += `\n*Pengeluaran Insidental (per Kategori):*\n`
    for (const [kategori, total] of sortedCategories) {
      msg += `• ${kategori}: ${formatRupiah(total)}\n`
    }
  }

  msg += `\nDetail lengkap: https://ipl-talago.netlify.app/pengeluaran`
  return msg
}

export { getAvailableYears }
