// Суммы храним в копейках (целые числа), чтобы не было ошибок округления.

// Что показать, когда цены ещё нет. Это не 0 ₽.
export const NO_PRICE = '—'

// Сумма подобранных позиций. null = не подобрано ничего, суммы нет.
export function matchedTotalKopecks(items) {
  const priced = items.filter((item) => item.status === 'matched' && item.lineTotalKopecks != null)
  if (priced.length === 0) return null
  return priced.reduce((sum, item) => sum + item.lineTotalKopecks, 0)
}

// 13178600 → «131 786 ₽». Копейки показываем, только если они есть.
export function formatRub(kopecks) {
  if (kopecks == null) return NO_PRICE
  const digits = kopecks % 100 === 0 ? 0 : 2
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(kopecks / 100)
}
