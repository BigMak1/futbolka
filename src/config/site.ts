import type { GarmentId, GarmentSide, PrintTemplateId, SizeCode } from '../types/store';

const rawTelegramUsername =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_TELEGRAM_USERNAME) ||
  'brrezhnev';

const rawYmCounterId =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_YM_COUNTER_ID) ||
  '';

export const SITE_CONFIG = {
  brandName: 'futbolka®',
  telegramUsername: rawTelegramUsername.replace(/^@/, '').trim() || 'brrezhnev',
  ymCounterId: rawYmCounterId.trim(),
  pickupAddress: 'Санкт-Петербург, Кронверкский пр., 49 (выдача по договорённости)',
  productionLeadTime: '2–4 рабочих дня',
  prices: {
    /** Чистая база без принта (розница) */
    teeBase: 1890,
    hoodieBase: 3990,
    /** Базовая ставка B2B при тираже 30+ шт. (со стандартным принтом даёт ровно 1 590 ₽ и 3 190 ₽ из финмодели) */
    teeB2BBase30: 1310,
    hoodieB2BBase30: 2910,
    /** Тарифы нанесения DTF (в целых рублях) */
    smallPrint: 250,
    standardPrint: 400,
    largePrint: 600,
    sleevePrint: 250,
    extraLayerSameSide: 150,
    /** Разовые услуги дизайнера на 1 макет (не умножаются на тираж) */
    designerHelp: 500,
    b2bDesignPackage: 3000,
    /** Доставка */
    courierDelivery: 390,
  },
} as const;

export const SIZES: SizeCode[] = ['S', 'M', 'L', 'XL'];

export interface SideMeta {
  id: GarmentSide;
  label: string;
  shortLabel: string;
  isSleeve: boolean;
}

export const GARMENT_SIDES: SideMeta[] = [
  { id: 'front', label: 'Спереди', shortLabel: 'Спереди', isSleeve: false },
  { id: 'back', label: 'Сзади', shortLabel: 'Сзади', isSleeve: false },
  { id: 'leftSleeve', label: 'Левый рукав', shortLabel: 'Слева', isSleeve: true },
  { id: 'rightSleeve', label: 'Правый рукав', shortLabel: 'Справа', isSleeve: true },
];

export const SIDE_LABEL_MAP: Record<GarmentSide, string> = {
  front: 'Спереди',
  back: 'Сзади',
  leftSleeve: 'Левый рукав',
  rightSleeve: 'Правый рукав',
};

export interface SideZoneSpec {
  image: string;
  zone: {
    topPercent: number;
    leftPercent: number;
    widthPercent: number;
    heightPercent: number;
  };
}

export interface GarmentSpec {
  id: GarmentId;
  shortName: string;
  title: string;
  colorName: string;
  fabricLine: string;
  density: string;
  fit: string;
  basePrice: number;
  b2bTargetPrice: number;
  studioImage: string;
  sides: Record<GarmentSide, SideZoneSpec>;
}

export const GARMENTS: Record<GarmentId, GarmentSpec> = {
  tee: {
    id: 'tee',
    shortName: 'Футболка',
    title: 'Белая футболка',
    colorName: 'Тёплый белый',
    fabricLine: 'Белая · хлопок 350 г/м² · boxy-посадка',
    density: '350 г/м²',
    fit: 'Boxy-силуэт',
    basePrice: SITE_CONFIG.prices.teeBase,
    b2bTargetPrice: 1590,
    studioImage: '/assets/studio-white-tee.png',
    sides: {
      front: {
        image: '/assets/studio-white-tee.png',
        zone: { topPercent: 25, leftPercent: 50, widthPercent: 40, heightPercent: 48 },
      },
      back: {
        image: '/assets/studio-white-tee-back.png',
        zone: { topPercent: 22, leftPercent: 50, widthPercent: 42, heightPercent: 52 },
      },
      leftSleeve: {
        image: '/assets/studio-white-tee-left.png',
        zone: { topPercent: 45, leftPercent: 50, widthPercent: 26, heightPercent: 26 },
      },
      rightSleeve: {
        image: '/assets/studio-white-tee-right.png',
        zone: { topPercent: 45, leftPercent: 50, widthPercent: 26, heightPercent: 26 },
      },
    },
  },
  hoodie: {
    id: 'hoodie',
    shortName: 'Худи',
    title: 'Синее худи',
    colorName: 'Глубокий синий',
    fabricLine: 'Синее · плотный футер 460 г/м² · оверсайз',
    density: '460 г/м²',
    fit: 'Свободный оверсайз',
    basePrice: SITE_CONFIG.prices.hoodieBase,
    b2bTargetPrice: 3190,
    studioImage: '/assets/studio-blue-hoodie.png',
    sides: {
      front: {
        image: '/assets/studio-blue-hoodie.png',
        zone: { topPercent: 32, leftPercent: 50, widthPercent: 36, heightPercent: 28 },
      },
      back: {
        image: '/assets/studio-blue-hoodie-back.png',
        zone: { topPercent: 32, leftPercent: 50, widthPercent: 40, heightPercent: 44 },
      },
      leftSleeve: {
        image: '/assets/studio-blue-hoodie-left.png',
        zone: { topPercent: 46, leftPercent: 50, widthPercent: 16, heightPercent: 34 },
      },
      rightSleeve: {
        image: '/assets/studio-blue-hoodie-right.png',
        zone: { topPercent: 46, leftPercent: 50, widthPercent: 16, heightPercent: 34 },
      },
    },
  },
};

export interface PrintTemplate {
  id: PrintTemplateId;
  name: string;
  category: string;
  swatchBg: string;
  cardSvg: string;
  studioSvg: string;
  heroSvg?: string;
}

export const PRINTS: PrintTemplate[] = [
  {
    id: 'orbit',
    name: 'Орбита',
    category: 'ГЕОМЕТРИЯ',
    swatchBg: '#DCE6FF',
    cardSvg: '/assets/print-orbit-card.svg',
    studioSvg: '/assets/print-orbit.svg',
    heroSvg: '/assets/print-orbit-hero.svg',
  },
  {
    id: 'bloom',
    name: 'Цветение',
    category: 'БОТАНИКА',
    swatchBg: '#F9DFD1',
    cardSvg: '/assets/print-bloom-card.svg',
    studioSvg: '/assets/print-bloom.svg',
  },
  {
    id: 'wave',
    name: 'Волна',
    category: 'РИТМ',
    swatchBg: '#E4E7DB',
    cardSvg: '/assets/print-wave-card.svg',
    studioSvg: '/assets/print-wave.svg',
  },
  {
    id: 'sunset',
    name: 'Закат',
    category: 'АКЦЕНТ',
    swatchBg: '#F5E4DB',
    cardSvg: '/assets/print-sunset.svg',
    studioSvg: '/assets/print-sunset.svg',
  },
];

export const PRINT_MAP: Record<PrintTemplateId, PrintTemplate> = {
  orbit: PRINTS[0],
  bloom: PRINTS[1],
  wave: PRINTS[2],
  sunset: PRINTS[3],
};

export interface SizeSpec {
  size: SizeCode;
  heightRange: string;
  minHeight: number;
  maxHeight: number;
  chestCm: number;
  lengthCm: number;
  sleeveTeeCm: number;
  sleeveHoodieCm: number;
}

export const SIZE_CHART: SizeSpec[] = [
  {
    size: 'S',
    heightRange: '158–168 см',
    minHeight: 150,
    maxHeight: 168,
    chestCm: 55,
    lengthCm: 68,
    sleeveTeeCm: 44,
    sleeveHoodieCm: 73,
  },
  {
    size: 'M',
    heightRange: '168–176 см',
    minHeight: 169,
    maxHeight: 176,
    chestCm: 58,
    lengthCm: 71,
    sleeveTeeCm: 46,
    sleeveHoodieCm: 76,
  },
  {
    size: 'L',
    heightRange: '176–184 см',
    minHeight: 177,
    maxHeight: 184,
    chestCm: 61,
    lengthCm: 74,
    sleeveTeeCm: 48,
    sleeveHoodieCm: 79,
  },
  {
    size: 'XL',
    heightRange: '184–195 см',
    minHeight: 185,
    maxHeight: 210,
    chestCm: 64,
    lengthCm: 77,
    sleeveTeeCm: 50,
    sleeveHoodieCm: 82,
  },
];

export function recommendSizeByHeight(heightCm: number, preferLoose: boolean): SizeCode {
  const adjusted = preferLoose ? heightCm + 4 : heightCm;
  if (adjusted <= 168) return 'S';
  if (adjusted <= 176) return 'M';
  if (adjusted <= 184) return 'L';
  return 'XL';
}

export function formatRub(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`;
}
