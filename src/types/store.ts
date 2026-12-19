export type GarmentId = 'tee' | 'hoodie';
export type SizeCode = 'S' | 'M' | 'L' | 'XL';
export type PrintTemplateId = 'orbit' | 'bloom' | 'wave' | 'sunset';
export type GarmentSide = 'front' | 'back' | 'leftSleeve' | 'rightSleeve';
export type DesignLayerKind = 'template' | 'upload' | 'text';
export type LayerTextColor = '#17181D' | '#FFFFFF' | '#0749EE';
export type LayerFontFamily = 'Unbounded' | 'Inter';
export type DesignServiceOption = 'none' | 'prep_500' | 'b2b_package_3000';
export type DeliveryMethod = 'pickup' | 'courier';
export type AppView = 'landing' | 'studio' | 'cart' | 'checkout' | 'success';

export type SizeQuantities = Record<SizeCode, number>;

export interface DesignLayer {
  id: string;
  kind: DesignLayerKind;
  templateId?: PrintTemplateId;
  imageDataUrl?: string;
  fileName?: string;
  text?: string;
  textColor?: LayerTextColor;
  fontFamily?: LayerFontFamily;
  /** Center X position inside the side's print zone (0..100%) */
  x: number;
  /** Center Y position inside the side's print zone (0..100%) */
  y: number;
  /** Scale percentage relative to default print size (35..140%) */
  scale: number;
  /** Rotation angle in degrees (-180..180) */
  rotation: number;
}

export interface StudioDesign {
  garmentId: GarmentId;
  layersBySide: Record<GarmentSide, DesignLayer[]>;
  designService: DesignServiceOption;
}

export interface CartItem {
  id: string;
  design: StudioDesign;
  sizes: SizeQuantities;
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
  totalQty: number;
  hasCustomUpload: boolean;
  telegramMessage: string;
  telegramUrl: string;
}
