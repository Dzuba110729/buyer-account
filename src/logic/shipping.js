// Диапазон сроков отгрузки по позициям в счёте.
// Сроки в данных записаны так: «2-3 рабочих дня после оплаты».

function days(number) {
  const tens = number % 100
  const ones = number % 10
  if (ones === 1 && tens !== 11) return 'рабочий день'
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return 'рабочих дня'
  return 'рабочих дней'
}

export function shippingRange(items) {
  const numbers = items
    .filter((item) => item.status === 'matched' && item.shippingEta)
    .flatMap((item) => item.shippingEta.match(/\d+/g).map(Number))
  if (numbers.length === 0) return null
  const from = Math.min(...numbers)
  const to = Math.max(...numbers)
  return `${from === to ? to : `${from}–${to}`} ${days(to)} после оплаты`
}
