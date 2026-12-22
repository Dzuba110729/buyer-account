// Состояние демо в адресе: ?state=...&payment=...
import { DEFAULT_STATE, STATE_IDS, hasInvoice } from './status.js'

export const PAYMENT_IDS = ['unpaid', 'checking', 'paid']

// Неверные значения заменяем на обычные, чтобы страница не ломалась.
export function readDemo(search) {
  const params = new URLSearchParams(search)
  const state = params.get('state')
  const payment = params.get('payment')
  const stateId = STATE_IDS.includes(state) ? state : DEFAULT_STATE
  const known = PAYMENT_IDS.includes(payment) && hasInvoice(stateId)
  return { stateId, payment: known ? payment : 'unpaid' }
}

export function writeDemo({ stateId, payment }) {
  return `?${new URLSearchParams({ state: stateId, payment })}`
}
