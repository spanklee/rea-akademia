// Единствен източник на данните за академията.
// Всички контакти, банкови реквизити, цени и валута се четат само оттук,
// за да няма разминавания между секциите на сайта и модула „Дневник“.

export const ACADEMY = {
  brand: "Рея",
  fullName: "Образователни услуги „Рея“",
  company: "„Рея Джи Ай Ес“ ЕООД",
  tagline: "Математика и български език за 2–7 клас — с ясни цели, малки групи и пробни изпити по модела на МОН.",

  address: {
    city: "гр. София",
    district: "ж.к. Хладилника",
    postcode: "1407",
    street: "ул. „Рилски езера“ № 2-4, етаж 2",
    hint: "Входът е вдясно на магазин „Мини март“.",
    lat: 42.661615,
    lng: 23.315784,
    mapsUrl: "https://maps.google.com/maps?q=loc:42.661615,23.315784",
  },

  phones: [
    { label: "Административни въпроси", value: "0886 60 67 89", tel: "+359886606789" },
    { label: "Учебна дейност", value: "0878 412 158", tel: "+359878412158" },
  ],

  email: "rhea_gis@abv.bg",
  hours: "Понеделник – неделя, 09:00 – 19:00 ч.",

  bank: {
    iban: "BG77 STSA 9300 0032 5815 86",
    bic: "STSABGSF",
    bankName: "ДСК АД",
    holder: "„Рея Джи Ай Ес“ ЕООД",
    referenceTemplate: "КОД НА КУРСА/ИМЕ И ФАМИЛИЯ НА УЧЕНИКА",
    referenceExample: "01-07/Петър Петров",
  },

  currency: { code: "EUR", symbol: "€", locale: "bg-BG" },

  rules: {
    paymentDueDay: 7,
    regularRegistration: "01 май – 30 август",
    summerRegistration: "01 май – 30 юни",
    scheduleAnnouncedBy: "30 септември",
    individualScheduleDays: 10,
  },

  documents: {
    application: { label: "Заявление", href: "dokumenti/zayavlenie.pdf" },
    gdpr: { label: "Декларация за съгласие за обработка на лични данни", href: "dokumenti/deklaracia-gdpr.pdf" },
  },

  /** Максимален размер на прикачен файл (MB) и позволени типове. */
  upload: {
    maxMb: 10,
    accept: ".pdf,.jpg,.jpeg,.png",
    mime: ["application/pdf", "image/jpeg", "image/png"],
  },
} as const;

export type Academy = typeof ACADEMY;
