// Состояния заявки глазами покупателя. Чистые функции без Vue.
import { matchedTotalKopecks } from './money.js'
import { shippingRange } from './shipping.js'
// Выдуманное предложение по позиции 10. Только для состояния full.
import exampleItem from '../data/example-item.json' with { type: 'json' }

export const DEFAULT_STATE = 'partial'

// Этапы обработки заявки. Оплата сюда не входит, она считается отдельно.
const STAGES = [
  { id: 'received', title: 'Заявка получена' },
  { id: 'matching', title: 'Подбор товаров' },
  { id: 'invoice', title: 'Счёт на подобранные позиции' },
  { id: 'final', title: 'Окончательное предложение' },
]

// matched: сколько первых позиций подобрано. rest: что с остальными.
// invoice: какой файл счёта подходит к состоянию (null = счёта нет).
const STATES = {
  received: {
    title: 'Заявка получена',
    description: 'Мы получили вашу заявку. Подбор товаров ещё не начался, поэтому цен пока нет.',
    buyerAction: 'Сейчас от вас ничего не нужно.',
    nextStep: 'Начнём подбирать товары у поставщиков.',
    stage: 'received',
    invoice: null,
    matched: 0,
    rest: 'pending',
    totalNote: 'Сумма появится после подбора товаров',
    isPreliminary: false,
    transitions: { startMatching: 'matching' },
  },
  matching: {
    title: 'Подбираем товары',
    description: 'Мы подбираем товары у поставщиков. Часть позиций уже с ценой.',
    buyerAction: 'Сейчас от вас ничего не нужно. Счёт появится после подбора.',
    nextStep: 'Закончим подбор и подготовим счёт.',
    stage: 'matching',
    invoice: null,
    matched: 5,
    rest: 'pending',
    totalNote: 'Предварительная сумма: подобрана только часть позиций',
    isPreliminary: true,
    transitions: { issueInvoice: 'partial' },
  },
  partial: {
    title: 'Счёт готов, 1 позицию ещё подбираем',
    description: 'Счёт на 9 позиций готов. Десятую позицию мы ещё подбираем.',
    buyerAction: 'Можно оплатить 9 позиций по счёту.',
    nextStep: 'Продолжим подбор позиции 10. Если поставщика не найдём, спросим вас, что делать.',
    stage: 'invoice',
    invoice: 'pending',
    matched: 9,
    rest: 'pending',
    totalNote: 'Без 1 позиции. Общая сумма заявки может измениться',
    isPreliminary: true,
    transitions: { askBuyer: 'question', foundSupplier: 'full' },
  },
  question: {
    title: 'Нужен ваш ответ по позиции 10',
    description: 'Поставщик для десятой позиции пока не найден. Можно подождать или убрать её из заявки.',
    buyerAction: 'Выберите: ждать подбора или убрать позицию.',
    nextStep: 'После вашего ответа продолжим подбор или уберём позицию 10 из заявки.',
    stage: 'invoice',
    invoice: 'pending',
    matched: 9,
    rest: 'pending',
    totalNote: 'Без 1 позиции. Общая сумма заявки может измениться',
    isPreliminary: true,
    choices: [
      { id: 'wait', label: 'Ждать подбора' },
      { id: 'remove', label: 'Убрать позицию' },
    ],
    transitions: { wait: 'partial', remove: 'final' },
  },
  final: {
    title: 'Предложение окончательное, 9 позиций',
    description: 'Десятая позиция убрана из заявки: по вашему решению или потому, что товар не нашёлся.',
    buyerAction: 'Оплатите счёт.',
    nextStep: 'Отгрузим товар. Срок по каждой позиции отсчитывается от оплаты.',
    stage: 'final',
    invoice: 'removed',
    matched: 9,
    rest: 'removed',
    totalNote: 'Итоговая сумма за 9 позиций',
    isPreliminary: false,
    transitions: {},
  },
  full: {
    title: 'Предложение окончательное, 10 позиций',
    description: 'Мы нашли поставщика для позиции 10. Её товар, цена и срок отгрузки здесь — пример.',
    buyerAction: 'Оплатите счёт.',
    nextStep: 'Отгрузим товар. Срок по каждой позиции отсчитывается от оплаты.',
    stage: 'final',
    invoice: 'full',
    matched: 10,
    rest: 'pending',
    totalNote: 'Итоговая сумма за 10 позиций. Цена позиции 10 — пример',
    isPreliminary: false,
    transitions: {},
  },
}

const INVOICE_SUFFIXES = { pending: '', removed: '-removed', full: '-10' }

export const STATE_IDS = Object.keys(STATES)

const PAYMENTS = {
  unpaid: { title: 'Не оплачено', description: 'Оплата по счёту ещё не поступила.', next: 'checking' },
  checking: {
    title: 'Проверяем платёж',
    description: 'Мы проверяем ваш платёж.',
    buyerAction: 'Платёж проверяется. Сейчас платить повторно не нужно.',
    next: 'paid',
  },
  paid: {
    title: 'Оплачено',
    description: 'Платёж получен. Сроки отгрузки отсчитываются с момента оплаты.',
    buyerAction: 'Счёт оплачен. Сейчас от вас ничего не нужно.',
    next: 'paid',
  },
}

const ITEM_STATUS_LABELS = {
  matched: 'Подобрано',
  pending: 'Подбираем',
  removed: 'Убрана из заявки',
}

function find(table, key) {
  if (!Object.hasOwn(table, key)) throw new Error(`Неизвестное значение: ${key}`)
  return table[key]
}

export function hasInvoice(stateId) {
  return find(STATES, stateId).invoice !== null
}

// action: startMatching, issueInvoice, askBuyer, foundSupplier (делает компания); wait, remove (покупатель).
export function nextState(stateId, action) {
  return find(find(STATES, stateId).transitions, action)
}

export function getPayment(stateId, paymentStatus = 'unpaid') {
  find(PAYMENTS, paymentStatus)
  const available = hasInvoice(stateId)
  const status = available ? paymentStatus : 'unpaid'
  const { title, description } = PAYMENTS[status]
  return {
    status,
    title,
    available,
    description: available ? description : 'Оплата станет доступна, когда будет готов счёт.',
  }
}

// Следующий шаг оплаты. Без счёта оплата всегда unpaid.
export function nextPayment(stateId, paymentStatus) {
  const { next } = find(PAYMENTS, paymentStatus)
  return hasInvoice(stateId) ? next : 'unpaid'
}

// Новый список позиций; данные заявки не меняются.
function buildItems(items, { matched, rest }) {
  return items.map((item, index) => {
    // Подобрана позиция без цены в заявке: берём пример и помечаем его.
    if (index < matched && item.status !== 'matched') {
      const { note, ...offer } = exampleItem
      if (offer.id !== item.id) throw new Error(`Нет примера для позиции ${item.id}`)
      return { ...item, ...offer, status: 'matched', statusLabel: ITEM_STATUS_LABELS.matched, isExample: true }
    }
    const status = index < matched ? 'matched' : rest
    const view = { ...item, status, statusLabel: ITEM_STATUS_LABELS[status] }
    if (status === 'matched') return view
    return {
      ...view,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    }
  })
}

function buildStages(currentId) {
  const current = STAGES.findIndex((stage) => stage.id === currentId)
  return STAGES.map((stage, index) => ({
    ...stage,
    progress: index < current ? 'done' : index === current ? 'current' : 'next',
  }))
}

// Статус оплаты в файле не меняется: объясняем это покупателю.
function buildInvoiceNote(hasFile, paymentStatus) {
  if (!hasFile) return null
  return paymentStatus === 'unpaid'
    ? 'В файле указан статус «не оплачено».'
    : 'В файле остаётся «не оплачено»: файл не меняется после оплаты.'
}

// Всё, что нужно экрану для одного состояния.
// answered: покупатель только что нажал «Ждать подбора».
export function getView(order, stateId = DEFAULT_STATE, paymentStatus = 'unpaid', { answered = false } = {}) {
  const state = find(STATES, stateId)
  const payment = getPayment(stateId, paymentStatus)
  const items = buildItems(order.items, state)
  // Пока нужен ответ по позиции 10, вопрос важнее текста про оплату.
  const paymentAction = state.choices ? undefined : PAYMENTS[payment.status].buyerAction
  const available = hasInvoice(stateId)
  return {
    id: stateId,
    title: state.title,
    description: state.description,
    buyerAction: paymentAction ?? state.buyerAction,
    nextStep: state.nextStep,
    answerNote: answered && stateId === 'partial' ? 'Ваш ответ принят: ждём подбора позиции 10.' : null,
    choices: state.choices ?? [],
    stages: buildStages(state.stage),
    hasInvoice: available,
    invoiceFile: available ? order.invoice.filename.replace('.pdf', `${INVOICE_SUFFIXES[state.invoice]}.pdf`) : null,
    invoiceNote: buildInvoiceNote(available, payment.status),
    shipping: available ? shippingRange(items) : null,
    payment,
    items,
    matchedCount: items.filter((item) => item.status === 'matched').length,
    totalKopecks: matchedTotalKopecks(items),
    totalNote: state.totalNote,
    isPreliminary: state.isPreliminary,
  }
}
