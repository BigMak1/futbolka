export type GarmentId = 'tee' | 'hoodie';
export type SizeCode = 'S' | 'M' | 'L' | 'XL';
export type PrintTemplateId = 'orbit' | 'bloom' | 'wave' | 'sunset';
export type PrintMode = 'none' | 'template' | 'custom';
export type DeliveryMethod = 'pickup' | 'courier';
export type AppView = 'landing' | 'studio' | 'cart' | 'checkout' | 'success';

export interface StudioDesign {
  garmentId: GarmentId;
  size: SizeCode;
  printMode: PrintMode;
  templateId: PrintTemplateId | null;
  customPrintDataUrl: string | null;
  customPrintName: string | null;
  caption: string;
  scale: number;
  offsetX: number;
  offsetY: number;
  designerHelp: boolean;
}

export interface CartItem {
  id: string;
  design: StudioDesign;
  quantity: number;
}

export interface CustomerCheckoutForm {
  customerName: string;
  contact: string;
  comment: string;
  deliveryMethod: DeliveryMethod;
  address: string;
}

export interface CompletedOrder {
  orderId: string;
  createdAt: string;
  items: CartItem[];
  customer: CustomerCheckoutForm;
  subtotal: number;
  deliveryCost: number;
  total: number;
  hasCustomUpload: boolean;
  telegramMessage: string;
  telegramUrl: string;
}
