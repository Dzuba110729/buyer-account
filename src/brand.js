// Название и логотип. Используются на сайте и в PDF-счёте.
export const BRAND = { name: 'Стыковка', tagline: 'снабжение по заявкам' }

// Логотип в квадрате 40×40: два звена трубы, которые соединяются.
export const LOGO = {
  background: '#163d24',
  strokeWidth: 4,
  paths: [
    { d: 'M18 13 H15 A7 7 0 0 0 15 27 H18 A7 7 0 0 0 25 20', color: '#ffffff' },
    { d: 'M22 27 H25 A7 7 0 0 0 25 13 H22 A7 7 0 0 0 15 20', color: '#7ee04b' },
  ],
}
