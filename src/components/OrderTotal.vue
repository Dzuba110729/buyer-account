<script setup>
import { formatRub } from '../logic/money.js'

defineProps({ view: Object, totalCount: Number, invoice: Object, href: String })
</script>

<template>
  <section class="card total">
    <div class="total__summary">
      <h2>Сумма</h2>
      <p class="total__value">{{ formatRub(view.totalKopecks) }}</p>
      <p class="muted">Подобрано {{ view.matchedCount }} из {{ totalCount }} позиций</p>
      <p v-if="view.shipping" class="muted">Отгрузка позиций из счёта: {{ view.shipping }}</p>
      <p :class="['total__note', { warning: view.isPreliminary }]">{{ view.totalNote }}</p>
    </div>
    <div class="total__invoice">
      <template v-if="view.hasInvoice">
        <a class="button" :href="href" :download="view.invoiceFile">Скачать счёт</a>
        <p class="muted">
          Учебный счёт {{ invoice.number }} на {{ view.matchedCount }} позиций, PDF. {{ view.invoiceNote }}
          Не для реальных платежей.
        </p>
      </template>
      <p v-else class="muted">Счёт ещё не готов.</p>
    </div>
  </section>
</template>
