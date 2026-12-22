import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shippingRange } from '../src/logic/shipping.js'

const item = (shippingEta, status = 'matched') => ({ status, shippingEta })

test('диапазон: самый ранний и самый поздний срок', () => {
  const items = [item('5-7 рабочих дней после оплаты'), item('2-3 рабочих дня после оплаты')]
  assert.equal(shippingRange(items), '2–7 рабочих дней после оплаты')
})

test('слово «день» согласуется с последним числом', () => {
  assert.equal(shippingRange([item('2-3 рабочих дня после оплаты')]), '2–3 рабочих дня после оплаты')
  assert.equal(shippingRange([item('20-21 рабочий день после оплаты')]), '20–21 рабочий день после оплаты')
})

test('неподобранные позиции не считаются; без сроков результата нет', () => {
  const items = [item('2-3 рабочих дня после оплаты'), item('30-40 рабочих дней после оплаты', 'removed')]
  assert.equal(shippingRange(items), '2–3 рабочих дня после оплаты')
  assert.equal(shippingRange([item(null, 'pending')]), null)
})
