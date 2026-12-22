<script setup>
import { computed, reactive, watchEffect } from 'vue'
import order from './data/order.json'
import { getView, nextPayment, nextState } from './logic/status.js'
import { readDemo, writeDemo } from './logic/url.js'
import DemoSwitch from './components/DemoSwitch.vue'
import OrderStatus from './components/OrderStatus.vue'
import OrderTotal from './components/OrderTotal.vue'
import OrderStages from './components/OrderStages.vue'
import PaymentBlock from './components/PaymentBlock.vue'
import OrderItems from './components/OrderItems.vue'
import PayerDetails from './components/PayerDetails.vue'

const demo = reactive(readDemo(window.location.search))
const view = computed(() => getView(order, demo.stateId, demo.payment))
const invoiceHref = import.meta.env.BASE_URL + order.invoice.filename

watchEffect(() => {
  window.history.replaceState(null, '', writeDemo(demo) + window.location.hash)
})

function setState(stateId) {
  demo.stateId = stateId
  if (!getView(order, stateId).hasInvoice) demo.payment = 'unpaid'
}

function choose(action) {
  setState(nextState(demo.stateId, action))
}

function advancePayment() {
  demo.payment = nextPayment(demo.stateId, demo.payment)
}
</script>

<template>
  <DemoSwitch
    :state-id="demo.stateId"
    :payment="demo.payment"
    :has-invoice="view.hasInvoice"
    @state="setState"
    @payment="demo.payment = $event"
  />
  <main class="page">
    <OrderStatus :number="order.number" :view="view" @choose="choose" />
    <OrderTotal
      :view="view"
      :total-count="order.totalCount"
      :invoice="order.invoice"
      :href="invoiceHref"
    />
    <OrderStages :stages="view.stages" />
    <PaymentBlock :payment="view.payment" @advance="advancePayment" />
    <OrderItems :items="view.items" :state-id="view.id" />
    <PayerDetails :payer="order.payer" />
  </main>
</template>
