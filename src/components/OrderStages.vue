<script setup>
defineProps({ stages: Array })
const LABELS = { done: 'Пройдено', current: 'Сейчас', next: 'Впереди' }
</script>

<template>
  <section class="card progress">
    <h2>Этапы обработки заявки</h2>
    <ol class="stages">
      <li
        v-for="stage in stages"
        :key="stage.id"
        :class="`stage stage--${stage.progress}`"
        :aria-current="stage.progress === 'current' ? 'step' : undefined"
      >
        <span class="stage__label">{{ LABELS[stage.progress] }}</span>
        {{ stage.title }}
      </li>
    </ol>
  </section>
</template>
