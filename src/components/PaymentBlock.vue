<script setup>
defineProps({ payment: Object })
defineEmits(['advance'])
const ACTIONS = { unpaid: 'Отметить оплату (демо)', checking: 'Подтвердить платёж (демо)' }
</script>

<template>
  <section class="card payment">
    <h2>Оплата</h2>
    <p>
      <span :class="`badge badge--${payment.status}`">{{ payment.title }}</span>
    </p>
    <p>{{ payment.description }}</p>
    <template v-if="payment.available && ACTIONS[payment.status]">
      <button type="button" class="button button--secondary" @click="$emit('advance')">
        {{ ACTIONS[payment.status] }}
      </button>
      <p class="muted">Кнопка только меняет статус на этой странице. Деньги не списываются.</p>
    </template>
  </section>
</template>
