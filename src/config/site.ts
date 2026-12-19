import type { GarmentId, PrintTemplateId, SizeCode } from '../types/store';

const rawTelegramUsername =
  (import.meta.env.VITE_TELEGRAM_USERNAME as string | undefined) || 'brrezhnev';

export const SITE_CONFIG = {
  brandName: 'futbolka®',
  telegramUsername: rawTelegramUsername.replace(/^@/, '').trim() || 'brrezhnev',
  ymCounterId: ((import.meta.env.VITE_YM_COUNTER_ID as string | undefined) || '').trim(),
  pickupAddress: 'Санкт-Петербург, Кронверкский пр., 49 (выдача по договорённости)',
  productionLeadTime: '2–4 рабочих дня',
  prices: {
    tee: 2290,
    hoodie: 4390,
    designerHelp: 500,
    courierDelivery: 390,
  },
} as const;

export interface GarmentSpec {
  id: GarmentId;
  shortName: string;
  title: string;
  colorName: string;
  fabricLine: string;
  density: string;
  fit: string;
  price: number;
  studioImage: string;
  previewZone: {
    topPercent: number;
    leftPercent: number;
    widthPercent: number;
    heightPercent: number;
  };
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
    price: SITE_CONFIG.prices.tee,
    studioImage: '/assets/studio-white-tee.png',
    previewZone: {
      topPercent: 34,
      leftPercent: 50,
      widthPercent: 28,
      heightPercent: 30,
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
    price: SITE_CONFIG.prices.hoodie,
    studioImage: '/assets/studio-blue-hoodie.png',
    previewZone: {
      topPercent: 36,
      leftPercent: 50,
      widthPercent: 25,
      heightPercent: 24,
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
  return `${amount.toLocaleString('ru-RU')} ₽`;
}
