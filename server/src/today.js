/** Сьогоднішня дата за Києвом у форматі РРРР-ММ-ДД */
export const todayInKyiv = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Kyiv' }).format(new Date());
