import test from 'node:test'
import assert from 'node:assert/strict'
import { readDemo, writeDemo } from '../src/logic/url.js'

test('состояние читается из адреса', () => {
  assert.deepEqual(readDemo('?state=final&payment=paid'), { stateId: 'final', payment: 'paid' })
})

test('неверные значения заменяются на обычные', () => {
  assert.deepEqual(readDemo('?state=toString&payment=free'), { stateId: 'partial', payment: 'unpaid' })
  assert.deepEqual(readDemo(''), { stateId: 'partial', payment: 'unpaid' })
})

test('без счёта оплата всегда unpaid', () => {
  assert.deepEqual(readDemo('?state=matching&payment=paid'), { stateId: 'matching', payment: 'unpaid' })
})

test('адрес читается обратно', () => {
  const demo = { stateId: 'question', payment: 'checking' }
  assert.deepEqual(readDemo(writeDemo(demo)), demo)
})
