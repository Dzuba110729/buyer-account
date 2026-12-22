// Делает три учебных счёта в public/ из src/data/order.json
// (и src/data/example-item.json для варианта на 10 позиций).
// Запуск: npm run invoice
import { createWriteStream, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import PDFDocument from 'pdfkit'
import { BRAND, LOGO } from '../src/brand.js'
import { getView } from '../src/logic/status.js'

const SUPPLIER = 'ООО Учебный поставщик'

const order = JSON.parse(readFileSync(new URL('../src/data/order.json', import.meta.url)))
if (getView(order, 'partial').totalKopecks !== order.totalKopecks) {
  throw new Error('Сумма позиций не совпадает с totalKopecks в order.json')
}

// 13178600 → «131 786,00»
const money = (kopecks) =>
  new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(kopecks / 100)

const COLOR = { text: '#14211a', muted: '#5d6a62', line: '#dfe4df', accent: '#163d24', soft: '#eef5ef', warn: '#ffedb8', warnText: '#4a3200' }
const LEFT = 40
const WIDTH = 515

const require = createRequire(import.meta.url)

// По одному файлу на каждый состав счёта.
for (const stateId of ['partial', 'final', 'full']) makeInvoice(getView(order, stateId))

function makeInvoice(view) {
  const matched = view.items.filter((item) => item.status === 'matched')
  const rest = view.items.filter((item) => item.status !== 'matched')
  const example = matched.filter((item) => item.isExample)
  const total = view.totalKopecks

  const doc = new PDFDocument({
    size: 'A4',
    margin: LEFT,
    // Постоянная дата: повторный запуск даёт такой же файл.
    info: { Title: `Учебный счёт ${order.invoice.number}`, Author: BRAND.name, CreationDate: new Date('2026-12-22T00:00:00Z') },
  })
  const out = new URL(`../public/${view.invoiceFile}`, import.meta.url)
  doc.pipe(createWriteStream(fileURLToPath(out)))
  doc.registerFont('regular', require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'))
  doc.registerFont('bold', require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'))

  function text(value, x, y, { font = 'regular', size = 9, color = COLOR.text, ...options } = {}) {
    doc.font(font).fontSize(size).fillColor(color).text(value, x, y, options)
    return doc.y
  }
  const box = (x, y, width, height, color) => doc.roundedRect(x, y, width, height, 8).fill(color)

  // Шапка: логотип, название, номер счёта
  doc.save().translate(LEFT, 40)
  box(0, 0, 40, 40, LOGO.background)
  for (const path of LOGO.paths) {
    doc.path(path.d).lineWidth(LOGO.strokeWidth).lineCap('round').stroke(path.color)
  }
  doc.restore()
  text(BRAND.name, LEFT + 50, 42, { font: 'bold', size: 18 })
  text(BRAND.tagline, LEFT + 50, 66, { color: COLOR.muted })
  text(`Учебный счёт ${order.invoice.number}`, LEFT + 200, 43, { font: 'bold', size: 15, width: WIDTH - 200, align: 'right' })
  text(`по заявке №${order.number}`, LEFT + 200, 66, { color: COLOR.muted, width: WIDTH - 200, align: 'right' })

  box(LEFT, 96, WIDTH, 28, COLOR.warn)
  text('Учебный документ. Вымышленные данные. Не для реальных платежей.', LEFT + 12, 104, { font: 'bold', color: COLOR.warnText })

  // Поставщик и плательщик
  function party(x, title, name, lines) {
    box(x, 136, 252, 100, COLOR.soft)
    text(title.toUpperCase(), x + 12, 144, { font: 'bold', size: 8, color: COLOR.muted })
    let y = text(name, x + 12, 158, { font: 'bold', size: 10, width: 228 })
    for (const line of lines) y = text(line, x + 12, y + 1, { width: 228 })
  }
  const { payer } = order
  party(LEFT, 'Поставщик', SUPPLIER, ['Вымышленная организация', 'Банковские реквизиты не указаны: документ учебный.'])
  party(LEFT + 263, 'Плательщик', payer.name, [`ИНН ${payer.inn} (тестовый)`, `КПП ${payer.kpp} (тестовый)`, payer.address, payer.email])

  // Таблица
  const COLUMNS = [
    { title: '№', width: 22, value: (item) => String(item.id) },
    { title: 'Товар', width: 187, value: () => '' }, // название и артикул рисуются отдельно, ниже
    { title: 'Кол-во', width: 46, align: 'right', value: (item) => `${item.quantity} ${item.unit}` },
    { title: 'Цена, руб.', width: 62, align: 'right', value: (item) => money(item.unitPriceKopecks) },
    { title: 'Сумма, руб.', width: 68, align: 'right', value: (item) => money(item.lineTotalKopecks) },
    { title: 'Срок отгрузки', width: 130, value: (item) => item.shippingEta },
  ]

  function row(y, cells) {
    let x = LEFT
    let bottom = y
    cells.forEach(({ value, width, ...style }) => {
      bottom = Math.max(bottom, text(value, x + 4, y, { size: 8.5, ...style, width: width - 8 }))
      x += width
    })
    return bottom
  }

  box(LEFT, 246, WIDTH, 24, COLOR.accent)
  row(253, COLUMNS.map(({ title, width, align }) => ({ value: title, width, align, font: 'bold', color: '#ffffff', size: 8 })))

  let y = 278
  for (const item of matched) {
    let bottom = row(y, COLUMNS.map(({ value, width, align }) => ({ value: value(item), width, align })))
    const name = item.isExample ? `ПРИМЕР. ${item.supplierName}` : item.supplierName
    const nameBottom = text(name, LEFT + 26, y, { size: 8.5, width: 179 })
    bottom = Math.max(bottom, text(`Артикул ${item.supplierSku}`, LEFT + 26, nameBottom + 1, { size: 7.5, color: COLOR.muted }))
    // Десятой строке нужно место: счёт должен помещаться на один лист.
    const gap = matched.length > 9 ? 5 : 7
    y = bottom + gap
    doc.moveTo(LEFT, y - gap / 2 - 0.5).lineTo(LEFT + WIDTH, y - gap / 2 - 0.5).lineWidth(0.5).stroke(COLOR.line)
  }

  // Итог
  y += 8
  box(LEFT, y, WIDTH, 52, COLOR.accent)
  text('Итого к оплате', LEFT + 14, y + 11, { font: 'bold', size: 12, color: '#ffffff' })
  text(`За ${matched.length} позиций из ${order.totalCount}`, LEFT + 14, y + 30, { color: '#c3d6c8' })
  text(`${money(total)} руб.`, LEFT + 200, y + 15, { font: 'bold', size: 20, color: '#ffffff', width: WIDTH - 214, align: 'right' })
  y = text('Учебная сумма; отдельное начисление НДС не предусмотрено.', LEFT, y + 60, { color: COLOR.muted })

  // Позиция с выдуманным предложением
  for (const item of example) {
    y += 14
    box(LEFT, y, WIDTH, 50, COLOR.warn)
    text(`Позиция ${item.id} — пример`, LEFT + 12, y + 10, { font: 'bold', size: 10, color: COLOR.warnText })
    text('Товар, артикул, цена и срок отгрузки выдуманы. Статус оплаты: не оплачено.', LEFT + 12, y + 28, { color: COLOR.warnText })
    y += 50
  }

  // Позиции без предложения
  for (const item of rest) {
    y += 14
    box(LEFT, y, WIDTH, 50, COLOR.warn)
    text('Не входит в этот счёт', LEFT + 12, y + 10, { font: 'bold', size: 10, color: COLOR.warnText })
    const reason = item.status === 'removed' ? 'убрана из заявки' : 'ожидает подбора'
    text(`Позиция ${item.id}: ${item.clientName}, ${item.quantity} ${item.unit} — ${reason}, в итог не включена.`, LEFT + 12, y + 28, { color: COLOR.warnText })
    y += 50
  }

  if (rest.length) text(`В счёт включены только ${matched.length} подобранных позиций. Статус оплаты: не оплачено.`, LEFT, y + 14)
  text('Учебный документ / Вымышленные реквизиты / Не для реальных платежей', LEFT, 790, { size: 8, color: COLOR.muted, lineBreak: false })

  doc.end()
}
