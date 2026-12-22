<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import BrandLogo from './BrandLogo.vue'

// Только разделы, которые есть на странице. icon: контур 24×24.
const LINKS = [
  { id: 'status', title: 'Статус заявки', icon: 'M4 11l8-7 8 7M6 10v10h12V10' },
  { id: 'total', title: 'Сумма и счёт', icon: 'M7 3h10v18l-5-3-5 3V3zM10 8h4M10 12h4' },
  { id: 'stages', title: 'Этапы', icon: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01' },
  { id: 'payment', title: 'Оплата', icon: 'M3 6h18v12H3V6zM3 10h18M7 15h4' },
  { id: 'items', title: 'Позиции', icon: 'M4 8l8-4 8 4v8l-8 4-8-4V8zM4 8l8 4 8-4M12 12v8' },
  { id: 'payer', title: 'Реквизиты', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c1-4 4-5 7-5s6 1 7 5' },
]

// На телефоне и планшете меню свёрнуто за кнопкой.
const open = ref(false)
const current = ref('status')

function readHash() {
  const id = window.location.hash.slice(1)
  if (LINKS.some((link) => link.id === id)) current.value = id
}
onMounted(() => {
  readHash()
  window.addEventListener('hashchange', readHash)
})
onUnmounted(() => window.removeEventListener('hashchange', readHash))
</script>

<template>
  <div class="side" @keydown.esc="open = false">
    <BrandLogo />
    <button type="button" class="side__toggle" :aria-expanded="open" aria-controls="menu" @click="open = !open">
      {{ open ? 'Закрыть' : 'Меню' }}
    </button>
    <nav id="menu" :class="['menu', { 'menu--open': open }]" aria-label="Разделы заявки">
      <p class="menu__label">Заявка</p>
      <a
        v-for="link in LINKS"
        :key="link.id"
        :href="`#${link.id}`"
        :class="['menu__link', { 'menu__link--current': current === link.id }]"
        :aria-current="current === link.id ? 'location' : undefined"
        @click="open = false; current = link.id"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="link.icon" /></svg>
        {{ link.title }}
      </a>
    </nav>
  </div>
</template>
