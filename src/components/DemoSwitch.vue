<script setup>
import { ref } from 'vue'
import { STATE_IDS, getView } from '../logic/status.js'
import { PAYMENT_IDS } from '../logic/url.js'
import order from '../data/order.json'

defineProps({ stateId: String, payment: String, hasInvoice: Boolean })
defineEmits(['state', 'payment'])

// На телефоне поля переключателя свёрнуты, чтобы не занимать первый экран.
const open = ref(false)

const states = STATE_IDS.map((id) => ({ id, title: getView(order, id).title }))
const payments = PAYMENT_IDS.map((id) => ({ id, title: getView(order, 'final', id).payment.title }))
</script>

<template>
  <aside class="demo" aria-label="Демо-переключатель">
    <div class="demo__inner" :class="{ 'demo__inner--open': open }">
      <p class="demo__label"><strong>Демо</strong> Это не часть кабинета покупателя</p>
      <button type="button" class="demo__toggle" :aria-expanded="open" @click="open = !open">
        {{ open ? 'Свернуть' : 'Настроить' }}
      </button>
      <label>
        Состояние заявки
        <select :value="stateId" @change="$emit('state', $event.target.value)">
          <option v-for="(state, index) in states" :key="state.id" :value="state.id">
            {{ index + 1 }}. {{ state.title }}
          </option>
        </select>
      </label>
      <label>
        Оплата
        <select :value="payment" :disabled="!hasInvoice" @change="$emit('payment', $event.target.value)">
          <option v-for="option in payments" :key="option.id" :value="option.id">{{ option.title }}</option>
        </select>
      </label>
    </div>
  </aside>
</template>
