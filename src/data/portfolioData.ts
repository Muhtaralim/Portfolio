import type { LucideIcon } from 'lucide-react';
import {
  Award,
  BookOpenText,
  ClipboardList,
  Clock,
  Compass,
  Feather,
  GraduationCap,
  HeartHandshake,
  IdCard,
  Lightbulb,
  Medal,
  Presentation,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react';

export interface PortfolioSectionMeta {
  id: number;
  slug: string;
  title: string;
  shortTitle: string;
  icon: LucideIcon;
  uploadHint: string;
  acceptedExamples: string;
}

export const PORTFOLIO_SECTIONS: PortfolioSectionMeta[] = [
  {
    id: 1,
    slug: 'general',
    title: 'Общие сведения о педагоге',
    shortTitle: 'О педагоге',
    icon: UserRound,
    uploadHint:
      'Здесь отображаются основные сведения с вашего слайда. Вы также можете прикрепить диплом, резюме или дополнительные документы.',
    acceptedExamples: 'Диплом, резюме, автобиография, личные фото (PDF, JPG, PNG, DOCX)',
  },
  {
    id: 2,
    slug: 'development',
    title: 'Профессиональное развитие и достижения',
    shortTitle: 'Развитие и достижения',
    icon: Award,
    uploadHint:
      'Загрузите грамоты, дипломы, благодарственные письма и награды за профессиональную и кураторскую деятельность.',
    acceptedExamples: 'Грамоты, дипломы, благодарности, сканы наград (PDF, JPG, PNG)',
  },
  {
    id: 3,
    slug: 'methodology',
    title: 'Методическая и творческая деятельность',
    shortTitle: 'Методика и творчество',
    icon: BookOpenText,
    uploadHint:
      'Загрузите методические разработки, планы открытых уроков, статьи, презентации и творческие проекты.',
    acceptedExamples: 'Методические пособия, презентации, статьи, фото уроков (PDF, PPTX, DOCX, JPG)',
  },
  {
    id: 4,
    slug: 'qualification',
    title: 'Повышение квалификации',
    shortTitle: 'Квалификация',
    icon: GraduationCap,
    uploadHint:
      'Загрузите сертификаты, свидетельства и удостоверения о прохождении курсов повышения квалификации и семинаров.',
    acceptedExamples: 'Сертификаты, удостоверения, программы курсов (PDF, JPG, PNG)',
  },
  {
    id: 5,
    slug: 'group-passport',
    title: 'Паспорт курируемой группы',
    shortTitle: 'Паспорт группы',
    icon: IdCard,
    uploadHint:
      'Загрузите паспорт группы 4ПВТ-23-2, список актива, ведомости успеваемости, диаграммы или характеристику группы.',
    acceptedExamples: 'Паспорт группы, таблицы, отчёты, схемы актива (PDF, DOCX, XLSX, JPG)',
  },
  {
    id: 6,
    slug: 'curatorial-hours',
    title: 'Кураторские часы',
    shortTitle: 'Кураторские часы',
    icon: Clock,
    uploadHint:
      'Загрузите сценарии проведённых кураторских часов, презентации, планы встреч и фотоотчёты с группой 4ПВТ-23-2.',
    acceptedExamples: 'Сценарии, презентации, фотоотчёты, протоколы (PDF, PPTX, DOCX, JPG, PNG)',
  },
  {
    id: 7,
    slug: 'documentation',
    title: 'Кураторская документация, воспитание и работа с родителями',
    shortTitle: 'Документация и родители',
    icon: ClipboardList,
    uploadHint:
      'Загрузите план воспитательной работы, журнал куратора, протоколы родительских собраний и материалы по работе с семьями.',
    acceptedExamples: 'Планы, протоколы собраний, отчёты, фото встреч (PDF, DOCX, XLSX, JPG)',
  },
  {
    id: 8,
    slug: 'group-pride',
    title: 'Моя группа — моя гордость',
    shortTitle: 'Моя группа',
    icon: HeartHandshake,
    uploadHint:
      'Загрузите лучшие фотографии группы 4ПВТ-23-2, отчёты о мероприятиях, волонтёрстве, традициях и отзывы студентов.',
    acceptedExamples: 'Фотогалерея группы, презентации, видео, отзывы (JPG, PNG, PDF, MP4)',
  },
  {
    id: 9,
    slug: 'student-achievements',
    title: 'Достижения студентов группы',
    shortTitle: 'Успехи студентов',
    icon: Trophy,
    uploadHint:
      'Загрузите дипломы, грамоты, сертификаты олимпиад, конкурсов, хакатонов, научных и спортивных побед студентов группы 4ПВТ-23-2.',
    acceptedExamples: 'Дипломы студентов, грамоты, сертификаты, фото награждений (PDF, JPG, PNG)',
  },
  {
    id: 10,
    slug: 'conclusion',
    title: 'Заключение',
    shortTitle: 'Заключение',
    icon: Feather,
    uploadHint:
      'Добавьте итоговый текст, педагогическое кредо, выводы или прикрепите итоговую презентацию и документы.',
    acceptedExamples: 'Итоговый текст, презентация, отзывы, благодарности (PDF, DOCX, PPTX, JPG)',
  },
  {
    id: 11,
    slug: 'pedagogical-group-achievements',
    title: 'Педагогическая деятельность и достижения группы',
    shortTitle: 'Пед. деятельность и группа',
    icon: Compass,
    uploadHint:
      'Загрузите материалы или всю папку «Педагогическая деятельность, достижения группы» (отчёты, грамоты, фото, таблицы).',
    acceptedExamples: 'Отчёты, грамоты, фото, презентации, таблицы (PDF, DOCX, PPTX, XLSX, JPG)',
  },
  {
    id: 12,
    slug: 'curatorial-presentations',
    title: 'Презентации для кураторского часа',
    shortTitle: 'Презентации куратор. часа',
    icon: Presentation,
    uploadHint:
      'Загрузите презентации PowerPoint, PDF-слайды и материалы из папки «Презентации для кураторского часа».',
    acceptedExamples: 'Презентации, слайды, раздаточные материалы (PPTX, PPT, PDF, JPG, PNG)',
  },
  {
    id: 13,
    slug: 'professional-achievements',
    title: 'Профессиональные достижения',
    shortTitle: 'Проф. достижения',
    icon: Medal,
    uploadHint:
      'Загрузите дипломы, сертификаты, грамоты и награды из папки «Профессиональные достижения».',
    acceptedExamples: 'Дипломы, грамоты, благодарности, сканы наград (PDF, JPG, PNG, DOCX)',
  },
  {
    id: 14,
    slug: 'parents',
    title: 'Родители',
    shortTitle: 'Родители',
    icon: Users,
    uploadHint:
      'Загрузите протоколы родительских собраний, памятки, отчёты и фотографии из папки «Родители».',
    acceptedExamples: 'Протоколы, памятки, фото собраний, анкеты (PDF, DOCX, XLSX, JPG, PNG)',
  },
  {
    id: 15,
    slug: 'creative-working-groups',
    title: 'Участие в творческих (экспертных, рабочих) группах, проектах',
    shortTitle: 'Творческие группы и проекты',
    icon: Lightbulb,
    uploadHint:
      'Загрузите приказы, справки, протоколы и материалы проектов из папки «Участие в творческих (экспертных, рабочих) группах, проектах».',
    acceptedExamples: 'Приказы, справки, проектные работы, фото (PDF, DOCX, PPTX, JPG, PNG)',
  },
];

export interface CuratorProfileData {
  fullName: string;
  contestTitle: string;
  groupName: string;
  education: string;
  teachingExperience: string;
  curatorialExperience: string;
  values: string[];
}

export const DEFAULT_CURATOR_PROFILE: CuratorProfileData = {
  fullName: 'Иманбекова Назипа Бекболатовна',
  contestTitle: '«Лучший куратор — 2026»',
  groupName: '4ПВТ-23-2',
  education:
    'Имеет высшее образование, окончила университет «Аулие-Ата» по специальности «Информационные системы (в экономике)».',
  teachingExperience: '16 лет',
  curatorialExperience: '4 года',
  values: [
    'Доверие',
    'Уважение',
    'Ответственность',
    'Профессионализм',
    'Развитие',
    'Инновации',
  ],
};

export const CURATOR_PROFILE_FALLBACK =
  'Иманбекова Назипа Бекболатовна · Группа 4ПВТ-23-2 · «Лучший куратор — 2026»';
