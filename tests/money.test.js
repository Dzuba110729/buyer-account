import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchedTotalKopecks, formatRub, NO_PRICE } from '../src/logic/money.js'
import order from '../src/data/order.json' with { type: 'json' }

// Intl ставит неразрывные пробелы, в проверках заменяем их на обычные
const plain = (text) => text.replace(/\s/g, ' ')

test('сумма подобранных позиций равна 131 786 ₽ и итогу из order.json', () => {
  const total = matchedTotalKopecks(order.items)
  assert.equal(total, 13178600)
  assert.equal(total, order.totalKopecks)
  assert.equal(plain(formatRub(total)), '131 786 ₽')
})

test('позиции без цены не входят в сумму', () => {
  const items = [
    { status: 'matched', lineTotalKopecks: 100 },
    { status: 'pending', lineTotalKopecks: null },
  ]
  assert.equal(matchedTotalKopecks(items), 100)
})

test('если нет ни одной цены, суммы нет (это не 0 ₽)', () => {
  assert.equal(matchedTotalKopecks([]), null)
  assert.equal(matchedTotalKopecks([{ status: 'pending', lineTotalKopecks: null }]), null)
  assert.equal(formatRub(null), NO_PRICE)
  assert.equal(formatRub(undefined), NO_PRICE)
})

test('формат рублей по-русски', () => {
  assert.equal(plain(formatRub(203800)), '2 038 ₽')
  assert.equal(plain(formatRub(150)), '1,50 ₽')
  assert.equal(plain(formatRub(0)), '0 ₽')
})
