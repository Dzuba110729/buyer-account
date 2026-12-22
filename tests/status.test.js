import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  STATE_IDS, DEFAULT_STATE, getView, nextState, hasInvoice, getPayment, nextPayment,
} from '../src/logic/status.js'
import order from '../src/data/order.json' with { type: 'json' }

const statuses = (view) => view.items.map((item) => item.status)
const stages = (view) => view.stages.map((stage) => stage.progress)

test('6 состояний, по умолчанию partial', () => {
  assert.deepEqual(STATE_IDS, ['received', 'matching', 'partial', 'question', 'final', 'full'])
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

test('счёт есть в partial, question, final, full', () => {
  assert.deepEqual(STATE_IDS.filter(hasInvoice), ['partial', 'question', 'final', 'full'])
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

test('у каждого состояния есть строка «что будет дальше»', () => {
  const lines = STATE_IDS.map((id) => getView(order, id).nextStep)
  lines.forEach((line, index) => assert.ok(line, STATE_IDS[index]))
})

test('full: все 10 подобраны, 10-я помечена как пример', () => {
  const view = getView(order, 'full')
  assert.equal(nextState('partial', 'foundSupplier'), 'full')
  assert.deepEqual(statuses(view), Array(10).fill('matched'))
  assert.equal(view.items[9].isExample, true)
  assert.ok(view.items[9].supplierName && view.items[9].shippingEta)
  assert.equal(view.items[9].lineTotalKopecks, view.items[9].unitPriceKopecks * view.items[9].quantity)
  assert.equal(view.totalKopecks, order.totalKopecks + view.items[9].lineTotalKopecks)
  assert.equal(view.isPreliminary, false)
  assert.match(view.totalNote, /пример/i)
  assert.equal(view.items.filter((item) => item.isExample).length, 1)
})

test('пример не попадает в другие состояния и в order.json', () => {
  for (const id of STATE_IDS.filter((id) => id !== 'full')) {
    assert.ok(getView(order, id).items.every((item) => !item.isExample), id)
  }
  assert.equal(order.items[9].unitPriceKopecks, null)
})

test('у каждого состояния со счётом свой подходящий файл', () => {
  const file = (id) => getView(order, id).invoiceFile
  assert.equal(file('received'), null)
  assert.equal(file('matching'), null)
  assert.equal(file('partial'), 'invoice-demo.pdf')
  assert.equal(file('question'), 'invoice-demo.pdf')
  assert.equal(file('final'), 'invoice-demo-removed.pdf')
  assert.equal(file('full'), 'invoice-demo-10.pdf')
})

test('«Ваш ответ принят» только после ответа покупателя', () => {
  assert.equal(getView(order).answerNote, null)
  assert.equal(getView(order, 'partial', 'unpaid').answerNote, null)
  assert.match(getView(order, 'partial', 'unpaid', { answered: true }).answerNote, /Ваш ответ принят/)
  assert.equal(getView(order, 'question', 'unpaid', { answered: true }).answerNote, null)
})

test('пояснение у кнопки счёта: в файле всегда «не оплачено»', () => {
  const note = (state, payment) => getView(order, state, payment).invoiceNote
  for (const id of ['partial', 'question', 'final', 'full']) {
    assert.match(note(id), /«не оплачено»/, id)
    assert.match(note(id, 'paid'), /«не оплачено».*не меняется после оплаты/, id)
    assert.doesNotMatch(note(id), /ожидает подбора/, id)
  }
  assert.equal(note('matching'), null)
})

test('срок отгрузки у суммы есть только вместе со счётом', () => {
  assert.equal(getView(order, 'matching').shipping, null)
  assert.equal(getView(order, 'partial').shipping, '2–7 рабочих дней после оплаты')
  assert.equal(getView(order, 'final').shipping, '2–7 рабочих дней после оплаты')
  assert.equal(getView(order, 'full').shipping, '2–10 рабочих дней после оплаты')
})
