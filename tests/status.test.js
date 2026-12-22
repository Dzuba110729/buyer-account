import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  STATE_IDS, DEFAULT_STATE, getView, nextState, hasInvoice, getPayment, nextPayment,
} from '../src/logic/status.js'
import order from '../src/data/order.json' with { type: 'json' }

const statuses = (view) => view.items.map((item) => item.status)
const stages = (view) => view.stages.map((stage) => stage.progress)

test('5 состояний, по умолчанию partial', () => {
  assert.deepEqual(STATE_IDS, ['received', 'matching', 'partial', 'question', 'final'])
  assert.equal(DEFAULT_STATE, 'partial')
  assert.equal(getView(order).id, 'partial')
})

test('у каждого состояния есть тексты для покупателя и один текущий этап', () => {
  for (const id of STATE_IDS) {
    const view = getView(order, id)
    assert.ok(view.title && view.description && view.buyerAction, id)
    assert.equal(stages(view).filter((s) => s === 'current').length, 1, id)
    assert.equal(view.items.length, 10, id)
  }
})

test('этапы: пройден, текущий, следующий', () => {
  assert.deepEqual(stages(getView(order, 'received')), ['current', 'next', 'next', 'next'])
  assert.deepEqual(stages(getView(order, 'partial')), ['done', 'done', 'current', 'next'])
  assert.deepEqual(stages(getView(order, 'final')), ['done', 'done', 'done', 'current'])
})

test('received: цен и предложений нет', () => {
  const view = getView(order, 'received')
  assert.equal(view.totalKopecks, null)
  assert.equal(view.matchedCount, 0)
  for (const item of view.items) {
    assert.equal(item.status, 'pending')
    assert.equal(item.supplierName, null)
    assert.equal(item.unitPriceKopecks, null)
    assert.equal(item.lineTotalKopecks, null)
    assert.equal(item.shippingEta, null)
  }
})

test('matching: подобраны первые 5, сумма предварительная', () => {
  const view = getView(order, 'matching')
  assert.deepEqual(statuses(view), [...Array(5).fill('matched'), ...Array(5).fill('pending')])
  assert.equal(view.totalKopecks, 1630400 + 2896000 + 492000 + 455000 + 588000)
  assert.equal(view.isPreliminary, true)
  assert.match(view.totalNote, /Предварительная/)
  assert.equal(view.items[5].lineTotalKopecks, null)
})

test('partial и question: 9 подобраны, 10-я ждёт', () => {
  for (const id of ['partial', 'question']) {
    const view = getView(order, id)
    assert.deepEqual(statuses(view), [...Array(9).fill('matched'), 'pending'], id)
    assert.equal(view.totalKopecks, order.totalKopecks)
    assert.equal(view.items[9].lineTotalKopecks, null)
    assert.equal(view.isPreliminary, true)
  }
})

test('final: 10-я убрана, итог 131 786 ₽ окончательный', () => {
  const view = getView(order, 'final')
  assert.equal(view.items[9].status, 'removed')
  assert.equal(view.items[9].unitPriceKopecks, null)
  assert.equal(view.items[9].lineTotalKopecks, null)
  assert.equal(view.totalKopecks, 13178600)
  assert.equal(view.matchedCount, 9)
  assert.equal(view.isPreliminary, false)
})

test('исходные данные не меняются', () => {
  const before = JSON.stringify(order)
  STATE_IDS.forEach((id) => getView(order, id))
  assert.equal(JSON.stringify(order), before)
})

test('переходы между состояниями', () => {
  assert.equal(nextState('received', 'startMatching'), 'matching')
  assert.equal(nextState('matching', 'issueInvoice'), 'partial')
  assert.equal(nextState('partial', 'askBuyer'), 'question')
  assert.equal(nextState('question', 'wait'), 'partial')
  assert.equal(nextState('question', 'remove'), 'final')
})

test('запрещённые переходы и неизвестные значения дают ошибку', () => {
  assert.throws(() => nextState('partial', 'remove'))
  assert.throws(() => nextState('final', 'wait'))
  assert.throws(() => getView(order, 'нет такого'))
  assert.throws(() => getPayment('partial', 'нет такого'))
})

test('покупатель выбирает только в question', () => {
  for (const id of STATE_IDS) {
    const ids = getView(order, id).choices.map((c) => c.id)
    assert.deepEqual(ids, id === 'question' ? ['wait', 'remove'] : [], id)
  }
})

test('счёт есть только в partial, question, final', () => {
  assert.deepEqual(STATE_IDS.filter(hasInvoice), ['partial', 'question', 'final'])
})

test('без счёта оплата недоступна и всегда unpaid', () => {
  for (const id of ['received', 'matching']) {
    const payment = getPayment(id, 'paid')
    assert.equal(payment.status, 'unpaid', id)
    assert.equal(payment.available, false, id)
    assert.equal(nextPayment(id, 'unpaid'), 'unpaid', id)
  }
})

test('оплата: unpaid → checking → paid', () => {
  assert.equal(getPayment('partial').status, 'unpaid')
  assert.equal(getPayment('partial').available, true)
  assert.equal(nextPayment('partial', 'unpaid'), 'checking')
  assert.equal(nextPayment('partial', 'checking'), 'paid')
  assert.equal(nextPayment('partial', 'paid'), 'paid')
})

test('после paid сроки отсчитываются с оплаты', () => {
  assert.match(getPayment('final', 'paid').description, /Сроки отгрузки отсчитываются с момента оплаты/)
})

test('после оплаты покупателя не просят платить снова', () => {
  for (const id of ['partial', 'final']) {
    for (const paymentStatus of ['checking', 'paid']) {
      assert.doesNotMatch(getView(order, id, paymentStatus).buyerAction, /оплатите|можно оплатить/i)
    }
  }
})

test('расхождения файла счёта с экраном объяснены покупателю', () => {
  const note = (state, payment) => getView(order, state, payment).invoiceNote
  assert.match(note('partial'), /«не оплачено»/)
  assert.doesNotMatch(note('partial'), /ожидает подбора/)
  for (const payment of ['checking', 'paid']) assert.match(note('partial', payment), /не обновляется/)
  assert.match(note('final'), /позиция 10.*«ожидает подбора»/i)
  assert.match(note('final', 'paid'), /не обновляется/)
  assert.equal(note('matching'), null)
})
