import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartPricing,
  calculateItemPricing,
  calculateSideBreakdown,
  estimateWholesaleQuote,
  getLayerFee,
} from '../src/lib/pricing.ts';
import type { DesignLayer, SizeQuantities, StudioDesign } from '../src/types/store.ts';

function emptyDesign(garmentId: 'tee' | 'hoodie' = 'tee'): StudioDesign {
  return {
    garmentId,
    layersBySide: {
      front: [],
      back: [],
      leftSleeve: [],
      rightSleeve: [],
    },
    designService: 'none',
  };
}

function singleSize(size: 'S' | 'M' | 'L' | 'XL' = 'M', qty = 1): SizeQuantities {
  return { S: 0, M: 0, L: 0, XL: 0, [size]: qty };
}

test('pure base without layers matches base prices (1890 tee / 3990 hoodie)', () => {
  const teePrice = calculateItemPricing(emptyDesign('tee'), singleSize('M', 1));
  assert.equal(teePrice.baseUnitPrice, 1890);
  assert.equal(teePrice.printUnitFee, 0);
  assert.equal(teePrice.finalUnitPrice, 1890);
  assert.equal(teePrice.lineTotal, 1890);

  const hoodiePrice = calculateItemPricing(emptyDesign('hoodie'), singleSize('L', 1));
  assert.equal(hoodiePrice.baseUnitPrice, 3990);
  assert.equal(hoodiePrice.printUnitFee, 0);
  assert.equal(hoodiePrice.finalUnitPrice, 3990);
  assert.equal(hoodiePrice.lineTotal, 3990);
});

test('empty or whitespace-only text layers cost 0 RUB', () => {
  const design = emptyDesign('tee');
  design.layersBySide.front = [
    { id: 't1', kind: 'text', text: '   ', x: 50, y: 50, scale: 80, rotation: 0 },
  ];
  const res = calculateItemPricing(design, singleSize('M', 1));
  assert.equal(res.printUnitFee, 0);
  assert.equal(res.lineTotal, 1890);
});

test('1 standard front print equals exact financial model prices (2290 tee / 4390 hoodie)', () => {
  const tee = emptyDesign('tee');
  tee.layersBySide.front = [
    { id: 'p1', kind: 'template', templateId: 'orbit', x: 50, y: 50, scale: 100, rotation: 0 },
  ];
  assert.equal(calculateItemPricing(tee, singleSize('M', 1)).lineTotal, 2290);

  const hoodie = emptyDesign('hoodie');
  hoodie.layersBySide.front = [
    { id: 'p2', kind: 'template', templateId: 'orbit', x: 50, y: 50, scale: 100, rotation: 0 },
  ];
  assert.equal(calculateItemPricing(hoodie, singleSize('M', 1)).lineTotal, 4390);
});

test('scale thresholds adjust graphic print fee cleanly (250 / 400 / 600)', () => {
  const small: DesignLayer = { id: 'g1', kind: 'template', templateId: 'wave', x: 50, y: 50, scale: 60, rotation: 0 };
  const std: DesignLayer = { id: 'g2', kind: 'template', templateId: 'wave', x: 50, y: 50, scale: 100, rotation: 0 };
  const large: DesignLayer = { id: 'g3', kind: 'template', templateId: 'wave', x: 50, y: 50, scale: 125, rotation: 15 };

  assert.equal(getLayerFee('front', small), 250);
  assert.equal(getLayerFee('front', std), 400);
  assert.equal(getLayerFee('front', large), 600);
  assert.equal(getLayerFee('leftSleeve', large), 250);
  assert.equal(getLayerFee('rightSleeve', std), 250);
});

test('multi-layer pricing on the same side is invariant to layer order', () => {
  const textLayer: DesignLayer = {
    id: 'txt',
    kind: 'text',
    text: 'ITMO 28',
    x: 50,
    y: 75,
    scale: 70,
    rotation: 0,
  };
  const largeGraphic: DesignLayer = {
    id: 'img',
    kind: 'upload',
    imageDataUrl: 'data:image/png;base64,abc',
    fileName: 'art.png',
    x: 50,
    y: 45,
    scale: 120,
    rotation: -12,
  };

  const orderA = calculateSideBreakdown('front', [textLayer, largeGraphic]);
  const orderB = calculateSideBreakdown('front', [largeGraphic, textLayer]);

  assert.equal(orderA.totalFee, 750); // 600 primary + 150 extra
  assert.equal(orderB.totalFee, 750);
  assert.equal(orderA.primaryFee, 600);
  assert.equal(orderA.extraFee, 150);
});

test('multi-side printing sums front, back, leftSleeve, and rightSleeve accurately', () => {
  const design = emptyDesign('tee');
  design.layersBySide.front = [
    { id: 'f1', kind: 'template', templateId: 'orbit', x: 50, y: 50, scale: 100, rotation: 0 }, // +400
  ];
  design.layersBySide.back = [
    { id: 'b1', kind: 'text', text: 'TEAM 28', x: 50, y: 40, scale: 80, rotation: 0 }, // +250
    { id: 'b2', kind: 'template', templateId: 'bloom', x: 50, y: 65, scale: 100, rotation: 0 }, // primary 400 + 150 = +550
  ];
  design.layersBySide.leftSleeve = [
    { id: 'ls1', kind: 'template', templateId: 'sunset', x: 50, y: 50, scale: 80, rotation: 0 }, // +250
  ];
  design.layersBySide.rightSleeve = [
    { id: 'rs1', kind: 'text', text: 'SPB', x: 50, y: 50, scale: 70, rotation: 90 }, // +250
  ];

  const res = calculateItemPricing(design, singleSize('L', 1));
  assert.equal(res.printUnitFee, 400 + 550 + 250 + 250);
  assert.equal(res.finalUnitPrice, 1890 + 1450);
  assert.equal(res.lineTotal, 3340);
});

test('wholesale tier discounts scale cleanly and hit exact 1590 tee / 3190 hoodie at 30+ pcs', () => {
  const tee = emptyDesign('tee');
  tee.layersBySide.front = [
    { id: 'f1', kind: 'template', templateId: 'orbit', x: 50, y: 50, scale: 100, rotation: 0 },
  ];

  // 4 pcs -> retail
  const q4 = calculateItemPricing(tee, { S: 1, M: 1, L: 1, XL: 1 });
  assert.equal(q4.tier, 'retail');
  assert.equal(q4.finalUnitPrice, 2290);
  assert.equal(q4.lineTotal, 9160);

  // 5 pcs -> -15% -> 1950/pc
  const q5 = calculateItemPricing(tee, { S: 1, M: 2, L: 2, XL: 0 });
  assert.equal(q5.tier, 'tier5');
  assert.equal(q5.finalUnitPrice, 1950);
  assert.equal(q5.lineTotal, 9750);

  // 15 pcs -> -22% -> 1790/pc
  const q15 = calculateItemPricing(tee, { S: 3, M: 5, L: 5, XL: 2 });
  assert.equal(q15.tier, 'tier15');
  assert.equal(q15.finalUnitPrice, 1790);
  assert.equal(q15.lineTotal, 26850);

  // 30 pcs -> exact 1590/pc for tee, 3190/pc for hoodie!
  const q30Tee = calculateItemPricing(tee, { S: 5, M: 10, L: 10, XL: 5 });
  assert.equal(q30Tee.tier, 'tier30');
  assert.equal(q30Tee.finalUnitPrice, 1590);
  assert.equal(q30Tee.lineTotal, 47700);

  const hoodie = emptyDesign('hoodie');
  hoodie.layersBySide.front = [
    { id: 'h1', kind: 'template', templateId: 'orbit', x: 50, y: 50, scale: 100, rotation: 0 },
  ];
  const q30Hoodie = calculateItemPricing(hoodie, { S: 5, M: 10, L: 10, XL: 5 });
  assert.equal(q30Hoodie.tier, 'tier30');
  assert.equal(q30Hoodie.finalUnitPrice, 3190);
  assert.equal(q30Hoodie.lineTotal, 95700);
});

test('design services (+500 and +3000) are charged ONCE per design item, never multiplied by quantity', () => {
  const teePrep = emptyDesign('tee');
  teePrep.designService = 'prep_500';
  const resRetail = calculateItemPricing(teePrep, { S: 0, M: 3, L: 0, XL: 0 });
  assert.equal(resRetail.itemsSubtotal, 1890 * 3);
  assert.equal(resRetail.designServiceFee, 500);
  assert.equal(resRetail.lineTotal, 1890 * 3 + 500);

  const b2bBatch = emptyDesign('tee');
  b2bBatch.layersBySide.front = [
    { id: 'p1', kind: 'template', templateId: 'wave', x: 50, y: 50, scale: 100, rotation: 0 },
  ];
  b2bBatch.designService = 'b2b_package_3000';
  const resB2B = calculateItemPricing(b2bBatch, { S: 5, M: 10, L: 10, XL: 5 });
  assert.equal(resB2B.finalUnitPrice, 1590);
  assert.equal(resB2B.designServiceFee, 3000);
  assert.equal(resB2B.lineTotal, 1590 * 30 + 3000);
});

test('cart pricing combines items, one-time design fees, and delivery correctly', () => {
  const tee = emptyDesign('tee');
  tee.layersBySide.front = [
    { id: 'f1', kind: 'template', templateId: 'orbit', x: 50, y: 50, scale: 100, rotation: 0 },
  ];
  tee.designService = 'prep_500';

  const cart = calculateCartPricing([{ id: 'c1', design: tee, sizes: singleSize('M', 2) }], 'courier');
  assert.equal(cart.itemsSubtotal, 4580);
  assert.equal(cart.designServicesTotal, 500);
  assert.equal(cart.subtotal, 5080);
  assert.equal(cart.deliveryCost, 390);
  assert.equal(cart.total, 5470);
  assert.equal(cart.totalQty, 2);
});

test('landing wholesale estimator matches constructor B2B quote', () => {
  const quote = estimateWholesaleQuote({
    garmentId: 'tee',
    qty: 30,
    printPreset: 'one_side',
    includeDesignPackage: true,
  });
  assert.equal(quote.finalUnitPrice, 1590);
  assert.equal(quote.designFee, 3000);
  assert.equal(quote.total, 1590 * 30 + 3000);
});
