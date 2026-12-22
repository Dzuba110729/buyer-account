// Состояния заявки глазами покупателя. Чистые функции без Vue.
import { matchedTotalKopecks } from './money.js'

export const DEFAULT_STATE = 'partial'

// Этапы обработки заявки. Оплата сюда не входит, она считается отдельно.
const STAGES = [
  { id: 'received', title: 'Заявка получена' },
  { id: 'matching', title: 'Подбор товаров' },
  { id: 'invoice', title: 'Счёт на подобранные позиции' },
  { id: 'final', title: 'Окончательное предложение' },
]

// matched: сколько первых позиций подобрано. rest: что с остальными.
const STATES = {
  received: {
    title: 'Заявка получена',
    description: 'Мы получили вашу заявку. Подбор товаров ещё не начался, поэтому цен пока нет.',
    buyerAction: 'Сейчас от вас ничего не нужно.',
    stage: 'received',
    hasInvoice: false,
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
    stage: 'matching',
    hasInvoice: false,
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
    stage: 'invoice',
    hasInvoice: true,
    matched: 9,
    rest: 'pending',
    totalNote: 'Без 1 позиции. Общая сумма заявки может измениться',
    isPreliminary: true,
    transitions: { askBuyer: 'question' },
  },
  question: {
    title: 'Нужен ваш ответ по позиции 10',
    description: 'Поставщик для десятой позиции пока не найден. Можно подождать или убрать её из заявки.',
    buyerAction: 'Выберите: ждать подбора или убрать позицию.',
    stage: 'invoice',
    hasInvoice: true,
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
    stage: 'final',
    hasInvoice: true,
    matched: 9,
    rest: 'removed',
    totalNote: 'Итоговая сумма за 9 позиций',
    isPreliminary: false,
    transitions: {},
  },
}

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
  return find(STATES, stateId).hasInvoice
}

// action: startMatching, issueInvoice, askBuyer (делает компания); wait, remove (покупатель).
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

// Файл счёта один на все состояния. Объясняем, чем он расходится с экраном.
function buildInvoiceNote(state, paymentStatus) {
  if (!state.hasInvoice) return null
  const paymentNote = paymentStatus === 'unpaid'
    ? 'В файле указан статус «не оплачено».'
    : 'Статус «не оплачено» в файле не обновляется после оплаты.'
  if (state.rest !== 'removed') return paymentNote
  return `${paymentNote} Позиция 10 в файле значится как «ожидает подбора»: счёт составлен до того, как её убрали.`
}

// Всё, что нужно экрану для одного состояния.
export function getView(order, stateId = DEFAULT_STATE, paymentStatus = 'unpaid') {
  const state = find(STATES, stateId)
  const payment = getPayment(stateId, paymentStatus)
  const items = buildItems(order.items, state)
  // Пока нужен ответ по позиции 10, вопрос важнее текста про оплату.
  const paymentAction = state.choices ? undefined : PAYMENTS[payment.status].buyerAction
  return {
    id: stateId,
    title: state.title,
    description: state.description,
    buyerAction: paymentAction ?? state.buyerAction,
    choices: state.choices ?? [],
    stages: buildStages(state.stage),
    hasInvoice: state.hasInvoice,
    invoiceNote: buildInvoiceNote(state, payment.status),
    payment,
    items,
    matchedCount: items.filter((item) => item.status === 'matched').length,
    totalKopecks: matchedTotalKopecks(items),
    totalNote: state.totalNote,
    isPreliminary: state.isPreliminary,
  }
}
