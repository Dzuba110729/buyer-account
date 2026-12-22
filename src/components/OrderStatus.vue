<script setup>
defineProps({ number: String, view: Object })
defineEmits(['choose'])
</script>

<template>
  <header class="card hero">
    <p class="eyebrow">Кабинет покупателя</p>
    <h1>Заявка №{{ number }}</h1>
    <div class="summary" aria-live="polite">
      <p v-if="view.answerNote" class="answer">{{ view.answerNote }}</p>
      <p class="status">{{ view.title }}</p>
      <p class="next"><strong>Что будет дальше:</strong> {{ view.nextStep }}</p>
      <p class="description">{{ view.description }}</p>
      <div class="todo">
        <h2>Что сделать сейчас</h2>
        <p>{{ view.buyerAction }}</p>
        <div v-if="view.choices.length" class="actions">
          <button
            v-for="choice in view.choices"
            :key="choice.id"
            type="button"
            class="button button--secondary"
            @click="$emit('choose', choice.id)"
          >
            {{ choice.label }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
