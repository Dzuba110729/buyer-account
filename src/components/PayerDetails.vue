<script setup>
defineProps({ payer: Object })
</script>

<template>
  <section class="card wide">
    <h2>Реквизиты плательщика</h2>
    <dl class="payer">
      <dt>Название</dt>
      <dd>{{ payer.name }}</dd>
      <dt>ИНН</dt>
      <dd>{{ payer.inn }}</dd>
      <dt>КПП</dt>
      <dd>{{ payer.kpp }}</dd>
      <dt>Адрес</dt>
      <dd>{{ payer.address }}</dd>
      <dt>Эл. почта</dt>
      <dd>{{ payer.email }}</dd>
    </dl>
    <p class="muted">{{ payer.note }}</p>
  </section>
</template>
