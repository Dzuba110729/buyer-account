<script setup>
import { formatRub, NO_PRICE } from '../logic/money.js'

defineProps({ items: Array, stateId: String })

// Пока подбор не начался, «Подбираем» было бы неправдой.
const label = (item, stateId) => (stateId === 'received' ? 'Ждёт подбора' : item.statusLabel)
const offer = { pending: 'Предложения пока нет', removed: 'Не входит в предложение' }
</script>

<template>
  <section class="card wide positions">
    <h2>Позиции заявки</h2>
    <table class="items">
      <thead>
        <tr>
          <th scope="col">№</th>
          <th scope="col">Вы просили → Мы предлагаем</th>
          <th scope="col" class="num">Количество</th>
          <th scope="col" class="num">Цена</th>
          <th scope="col" class="num">Сумма</th>
          <th scope="col">Срок отгрузки</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.id" :class="`item item--${item.status}`">
          <td class="item__id">{{ item.id }}</td>
          <td class="item__names">
            <p class="item__caption">Вы просили</p>
            <p>{{ item.clientName }}</p>
            <p class="item__caption">→ Мы предлагаем</p>
            <p v-if="item.supplierName" class="item__supplier">
              {{ item.supplierName }}
              <span class="muted">Артикул {{ item.supplierSku }}</span>
            </p>
            <p v-else class="muted">{{ offer[item.status] }}</p>
            <span :class="`badge badge--${item.status}`">
              {{ label(item, stateId) }}
            </span>
            <span v-if="item.isExample" class="badge badge--example">Пример: товар, цена и срок выдуманы</span>
          </td>
          <td class="num" data-label="Количество">{{ item.quantity }} {{ item.unit }}</td>
          <td class="num" data-label="Цена">{{ formatRub(item.unitPriceKopecks) }}</td>
          <td class="num" data-label="Сумма">{{ formatRub(item.lineTotalKopecks) }}</td>
          <td data-label="Срок отгрузки">{{ item.shippingEta ?? NO_PRICE }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
