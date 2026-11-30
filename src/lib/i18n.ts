export type AppLang = 'ru' | 'kk';

const LANG_STORAGE_KEY = 'portfolio_2026_lang';

export function loadSavedLang(): AppLang {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'kk' ? 'kk' : 'ru';
  } catch {
    return 'ru';
  }
}

export function saveLang(lang: AppLang): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export interface LocalizedSectionCopy {
  title: string;
  shortTitle: string;
  descriptor: string;
}

export const SECTION_COPY_KK: Record<number, LocalizedSectionCopy> = {
  1: {
    title: 'Педагог туралы жалпы мәліметтер',
    shortTitle: 'Жалпы мәліметтер',
    descriptor: 'Білімі, еңбек өтілі және педагогикалық құндылықтары',
  },
  2: {
    title: 'Куратордың жетістіктері',
    shortTitle: 'Куратор жетістіктері',
    descriptor: 'Мақтау қағаздары, дипломдар және кәсіби марапаттар',
  },
  3: {
    title: 'Әдістемелік қоржын',
    shortTitle: 'Әдістемелік қоржын',
    descriptor: 'Әдістемелік әзірлемелер мен ашық сабақтар',
  },
  4: {
    title: 'Біліктілікті арттыру',
    shortTitle: 'Біліктілік',
    descriptor: 'Сертификаттар және біліктілікті арттыру курстары',
  },
  5: {
    title: '4ПВТ-23-2 тобының сипаттамасы',
    shortTitle: 'Топ сипаттамасы',
    descriptor: '4ПВТ-23-2 тобының құрамы, құрылымы және көрсеткіштері',
  },
  6: {
    title: 'Кураторлық сағаттар',
    shortTitle: 'Кураторлық сағаттар',
    descriptor: 'Сценарийлер, жоспарлар және фотоесептер',
  },
  7: {
    title: 'Тәрбие жұмысы',
    shortTitle: 'Тәрбие жұмысы',
    descriptor: 'Жоспарлар, хаттамалар және ата-аналармен байланыс',
  },
  8: {
    title: 'Топ өмірі',
    shortTitle: 'Топ өмірі',
    descriptor: 'Дәстүрлер, оқудан тыс өмір және топтың іс-шаралары',
  },
  9: {
    title: 'Студенттердің жетістіктері',
    shortTitle: 'Студенттер жетістігі',
    descriptor: 'Олимпиадалар, байқаулар және студенттердің жеңістері',
  },
  10: {
    title: 'Қорытынды',
    shortTitle: 'Қорытынды',
    descriptor: 'Жұмыс нәтижелері, түйін және педагогикалық ұстаным',
  },
  11: {
    title: 'Педагогикалық қызмет нәтижелері',
    shortTitle: 'Педагогикалық нәтижелер',
    descriptor: 'Педагогикалық жұмыс материалдары және топ табыстары',
  },
  12: {
    title: 'Кураторлық сағаттарға презентациялар',
    shortTitle: 'Презентациялар',
    descriptor: 'Кураторлық сағаттарды өткізуге арналған слайдтар',
  },
  13: {
    title: 'Куратордың кәсіби жетістіктері',
    shortTitle: 'Кәсіби жетістіктер',
    descriptor: 'Жеке кәсіби марапаттар мен жетістіктер',
  },
  14: {
    title: 'Ата-аналармен жұмыс',
    shortTitle: 'Ата-аналармен жұмыс',
    descriptor: 'Жиналыстар, хаттамалар және ата-аналармен өзара іс-қимыл',
  },
  15: {
    title: 'Шығармашылық және сараптамалық топтарға қатысу',
    shortTitle: 'Шығармашылық топтар',
    descriptor: 'Сараптамалық, шығармашылық топтар мен жобалардағы жұмыс',
  },
};

export const UI_TEXT = {
  ru: {
    brand: 'Портфолио · 2026',
    navHome: 'Главная',
    navContents: 'Содержание',
    navAbout: 'О педагоге',
    navAwards: 'Награды',
    navReviews: 'Отзывы',
    allSectionsBtn: 'Все разделы',
    drawerTitle: 'Навигация и поиск',
    searchPlaceholder: 'Поиск разделов, файлов, грамот, заметок...',
    editModeBtn: 'Режим редактирования',
    editModeActive: 'Редактирование открыто',
    exitEdit: 'Выйти',
    finishEdit: 'Завершить',
    qrCode: 'QR-код',
    fullPrint: 'Полный PDF',
    coverTag: 'Электронное портфолио',
    coverHeading: 'ПОРТФОЛИО',
    coverContestDefault: '«Лучший куратор — 2026»',
    curatorLabel: 'Куратор',
    groupLabel: 'Группа',
    experienceLabel: 'Стаж работы',
    curatorExpShort: 'куратор',
    openContents: 'Открыть содержание',
    backToCover: 'Титульная страница',
    contentsTitle: 'Содержание портфолио',
    additionalMaterials: 'Дополнительные материалы и папки',
    foldersCount: '5 папок',
    sectionsWord: 'разделов',
    filledSections: 'заполнено разделов',
    filesWord: 'файлов',
    notesWord: 'заметок',
    reviewsWord: 'отзывов',
    open: 'Открыть',
    emptySectionHint: 'В этот раздел пока не добавлены материалы.',
    printBtn: 'Печать',
    saveBackup: 'Сохранить копию',
    loadBackup: 'Загрузить копию',
    backupShort: 'Копия',
    restoreShort: 'Восстановить',
    prevSection: 'Предыдущий',
    nextSection: 'Следующий',
    back: 'Назад',
    endPortfolio: 'Конец портфолио',
    toContents: 'К содержанию',
    allCountSections: 'Все 15 разделов',
    cloudConnected: 'Облако подключено',
    cloudSignIn: 'Войти через Google (Облако)',
    cloudPublish: 'Опубликовать всё в облако',
    cloudPublishing: 'Синхронизация с облаком...',
    cloudPublished: 'Материалы опубликованы в облако — видны с любого телефона!',
    cloudSignOut: 'Выйти из Google',
    awardsTitle: 'Витрина наград и грамот',
    awardsSubtitle: 'Все загруженные грамоты, дипломы, сертификаты и подтверждающие документы из всех разделов портфолио',
    awardsAll: 'Все материалы',
    awardsOnlyAwards: 'Награды и грамоты',
    awardsOnlyCertificates: 'Повышение квалификации',
    awardsOnlyStudents: 'Победы студентов',
    awardsEmpty: 'Загруженные грамоты, дипломы и фотографии из разделов автоматически появятся на этой витрине.',
    reviewsTitle: 'Книга отзывов и благодарностей',
    reviewsSubtitle: 'Реальные слова благодарности и отзывы студентов группы 4ПВТ-23-2, родителей и коллег',
    reviewsAll: 'Все',
    roleStudent: 'Студент',
    roleParent: 'Родитель',
    roleColleague: 'Коллега',
    addReview: 'Добавить отзыв',
    reviewsEmpty: 'В книге благодарностей пока нет записей. В режиме редактирования можно добавить реальные отзывы студентов, родителей и коллег.',
    printDossierTitle: 'Сводная печать портфолио',
    printDossierSubtitle: 'Все заполненные разделы, тексты, фотографии, грамоты и отзывы в едином документе для сохранения в PDF или печати.',
    printNow: 'Печать / Сохранить в PDF',
  },
  kk: {
    brand: 'Портфолио · 2026',
    navHome: 'Басты бет',
    navContents: 'Мазмұны',
    navAbout: 'Педагог туралы',
    navAwards: 'Марапаттар',
    navReviews: 'Пікірлер',
    allSectionsBtn: 'Барлық бөлімдер',
    drawerTitle: 'Навигация және іздеу',
    searchPlaceholder: 'Бөлімдер, файлдар, грамоталар бойынша іздеу...',
    editModeBtn: 'Өңдеу режимі',
    editModeActive: 'Өңдеу режимі ашық',
    exitEdit: 'Шығу',
    finishEdit: 'Аяқтау',
    qrCode: 'QR-код',
    fullPrint: 'Толық PDF',
    coverTag: 'Электрондық портфолио',
    coverHeading: 'ПОРТФОЛИО',
    coverContestDefault: '«Үздік куратор — 2026»',
    curatorLabel: 'Куратор',
    groupLabel: 'Топ',
    experienceLabel: 'Еңбек өтілі',
    curatorExpShort: 'куратор',
    openContents: 'Мазмұнын ашу',
    backToCover: 'Титулдық бет',
    contentsTitle: 'Портфолио мазмұны',
    additionalMaterials: 'Қосымша материалдар мен папкалар',
    foldersCount: '5 папка',
    sectionsWord: 'бөлім',
    filledSections: 'толтырылған бөлім',
    filesWord: 'файл',
    notesWord: 'жазба',
    reviewsWord: 'пікір',
    open: 'Ашу',
    emptySectionHint: 'Бұл бөлімге әзірге материалдар жүктелмеген.',
    printBtn: 'Басып шығару',
    saveBackup: 'Көшірме сақтау',
    loadBackup: 'Көшірме жүктеу',
    backupShort: 'Көшірме',
    restoreShort: 'Қалпына келтіру',
    prevSection: 'Алдыңғы',
    nextSection: 'Келесі',
    back: 'Артқа',
    endPortfolio: 'Портфолио соңы',
    toContents: 'Мазмұнына',
    allCountSections: 'Барлық 15 бөлім',
    cloudConnected: 'Бұлт қосылды',
    cloudSignIn: 'Google арқылы кіру (Бұлт)',
    cloudPublish: 'Барлығын бұлтқа жариялау',
    cloudPublishing: 'Бұлтпен синхрондау...',
    cloudPublished: 'Материалдар бұлтқа сақталды — кез келген телефоннан көрінеді!',
    cloudSignOut: 'Google-дан шығу',
    awardsTitle: 'Марапаттар мен грамоталар витринасы',
    awardsSubtitle: 'Портфолионың барлық бөлімдерінен жүктелген дипломдар, грамоталар, сертификаттар және құжаттар',
    awardsAll: 'Барлық материалдар',
    awardsOnlyAwards: 'Марапаттар мен грамоталар',
    awardsOnlyCertificates: 'Біліктілікті арттыру',
    awardsOnlyStudents: 'Студенттер жеңісі',
    awardsEmpty: 'Бөлімдерге жүктелген грамоталар, дипломдар мен фотосуреттер осы витринада автоматты түрде көрсетіледі.',
    reviewsTitle: 'Алғыс және пікірлер кітабы',
    reviewsSubtitle: '4ПВТ-23-2 тобы студенттерінің, ата-аналар мен әріптестердің шынайы алғыс сөздері мен пікірлері',
    reviewsAll: 'Барлығы',
    roleStudent: 'Студент',
    roleParent: 'Ата-ана',
    roleColleague: 'Әріптес',
    addReview: 'Пікір қосу',
    reviewsEmpty: 'Алғыс кітабында әзірге жазбалар жоқ. Өңдеу режимінде студенттердің, ата-аналар мен әріптестердің нақты пікірлерін қосуға болады.',
    printDossierTitle: 'Портфолионы толық басып шығару',
    printDossierSubtitle: 'Толтырылған барлық бөлімдер, мәтіндер, фотосуреттер, грамоталар мен пікірлер бір PDF құжатында.',
    printNow: 'Басып шығару / PDF сақтау',
  },
} as const;
