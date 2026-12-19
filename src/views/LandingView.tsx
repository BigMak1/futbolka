import { useState } from 'react';
import { PRINTS, SITE_CONFIG, formatRub } from '../config/site';
import { trackEvent } from '../lib/analytics';
import { estimateWholesaleQuote, type WholesalePrintPreset } from '../lib/pricing';
import type { GarmentId, PrintTemplateId } from '../types/store';

interface LandingViewProps {
  onOpenStudio: (preset?: 'default' | 'pure-base') => void;
  onOpenWholesaleStudio: (params: {
    garmentId: GarmentId;
    qty: number;
    printPreset: WholesalePrintPreset;
    includeDesignPackage: boolean;
  }) => void;
  onOpenWholesaleModal: (params: {
    garmentId: GarmentId;
    qty: number;
    printPreset: WholesalePrintPreset;
    includeDesignPackage: boolean;
  }) => void;
  onSelectCollectionPrint: (templateId: PrintTemplateId) => void;
  onOpenSizeGuide: () => void;
}

type HeroPreviewKey = 'orbit' | 'bloom' | 'wave' | 'none';

const HERO_PREVIEW_OPTIONS: { key: HeroPreviewKey; label: string; tag: string; svg?: string }[] = [
  { key: 'orbit', label: 'Орбита', tag: 'ОБРАЗЕЦ / ОРБИТА · 2 290 ₽', svg: '/assets/print-orbit-hero.svg' },
  { key: 'bloom', label: 'Цветение', tag: 'ОБРАЗЕЦ / ЦВЕТЕНИЕ · 2 290 ₽', svg: '/assets/print-bloom-card.svg' },
  { key: 'wave', label: 'Волна', tag: 'ОБРАЗЕЦ / ВОЛНА · 2 290 ₽', svg: '/assets/print-wave-card.svg' },
  { key: 'none', label: 'Чистая база', tag: 'БАЗА БЕЗ ПРИНТА · 1 890 ₽' },
];

export function LandingView({
  onOpenStudio,
  onOpenWholesaleStudio,
  onOpenWholesaleModal,
  onSelectCollectionPrint,
  onOpenSizeGuide,
}: LandingViewProps) {
  const [heroPreview, setHeroPreview] = useState<HeroPreviewKey>('orbit');
  const [b2bGarment, setB2bGarment] = useState<GarmentId>('tee');
  const [b2bQty, setB2bQty] = useState(30);
  const [b2bPrint, setB2bPrint] = useState<WholesalePrintPreset>('one_side');
  const [b2bDesign, setB2bDesign] = useState(false);

  const activeHero =
    HERO_PREVIEW_OPTIONS.find((item) => item.key === heroPreview) || HERO_PREVIEW_OPTIONS[0];

  const b2bQuote = estimateWholesaleQuote({
    garmentId: b2bGarment,
    qty: b2bQty,
    printPreset: b2bPrint,
    includeDesignPackage: b2bDesign,
  });

  return (
    <>
      {/* 01 / HERO */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              ОНЛАЙН-СТУДИЯ ПЕЧАТИ, БАЗА И МЕРЧ
            </p>

            <h1 className="display-h1">
              Твоя вещь.
              <br />
              Твой принт.
            </h1>

            <p className="lead-copy" style={{ maxWidth: 495 }}>
              Плотные белые футболки 350 г/м² и худи. Бери чистую базу от{' '}
              {formatRub(SITE_CONFIG.prices.teeBase)}, собирай принт на груди, спине и рукавах или
              заказывай мерч партией от 5 штук.
            </p>

            <div className="hero-cta-group">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => onOpenStudio('default')}
              >
                Создать свой дизайн ↗
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => {
                  trackEvent('click_pure_base_cta', { source: 'hero' });
                  onOpenStudio('pure-base');
                }}
              >
                Чистая база · {formatRub(SITE_CONFIG.prices.teeBase)}
              </button>
            </div>

            <div className="hero-meta">
              <span className="hero-meta-price">
                ОТ {formatRub(SITE_CONFIG.prices.teeBase)} БАЗА
              </span>
              <span className="hero-meta-note">
                / 2 290 ₽ С ПРИНТОМ · ОПТ ОТ 1 590 ₽ · 4 РАКУРСА
              </span>
            </div>
          </div>

          <div className="hero-showcase">
            <img
              src="/assets/hero-white-tee.png"
              alt="Плотная белая футболка futbolka® 350 г/м² в студийном ракурсе"
              width={1024}
              height={687}
              fetchPriority="high"
              className="hero-showcase-img"
            />

            {activeHero.svg && (
              <div className="hero-print-overlay">
                <img src={activeHero.svg} alt="" aria-hidden="true" />
              </div>
            )}

            <span className="hero-sample-tag">{activeHero.tag}</span>

            <div className="hero-quick-bar" role="group" aria-label="Быстрый предпросмотр на футболке">
              {HERO_PREVIEW_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`hero-pill${heroPreview === option.key ? ' active' : ''}`}
                  aria-pressed={heroPreview === option.key}
                  onClick={() => {
                    setHeroPreview(option.key);
                    trackEvent('select_print', { source: 'hero_preview', print: option.key });
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="hero-showcase-caption">
              <span>01 / БЕЛАЯ БАЗА 350 Г/М²</span>
              <span>futbolka® studio</span>
            </div>
          </div>
        </div>
      </section>

      {/* ELECTRIC BLUE PROCESS STRIP */}
      <div className="blue-strip" aria-label="Три шага заказа">
        <div className="container blue-strip-inner">
          <span>01 / ВЫБЕРИ ОСНОВУ И РАКУРСЫ</span>
          <span className="blue-strip-star" aria-hidden="true">
            ✦
          </span>
          <span>02 / ДОБАВЬ ПРИНТЫ И НАДПИСИ</span>
          <span className="blue-strip-star" aria-hidden="true">
            ✦
          </span>
          <span>03 / ОТ 1 ШТ. ИЛИ ОПТОМ ОТ 5 ШТ.</span>
        </div>
      </div>

      {/* EDITORIAL BENTO — BASE QUALITY */}
      <section className="editorial-section" id="base-editorial">
        <div className="container">
          <div className="section-header-row">
            <div className="section-header-stack">
              <p className="eyebrow">01 / БАЗА БЕЗ КОМПРОМИССОВ</p>
              <h2 className="display-h2">Больше, чем просто белая футболка</h2>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                trackEvent('click_pure_base_cta', { source: 'editorial_section' });
                onOpenStudio('pure-base');
              }}
            >
              Взять базу за {formatRub(SITE_CONFIG.prices.teeBase)} ↗
            </button>
          </div>

          <div className="bento-grid">
            <article className="bento-card bento-card-dark">
              <div className="bento-dark-body">
                <div>
                  <p className="eyebrow" style={{ color: '#8FB0FF', marginBottom: 12 }}>
                    МАТЕРИАЛ
                  </p>
                  <p className="bento-big-stat">
                    350<span className="bento-stat-unit">г/м²</span>
                  </p>
                </div>
                <div>
                  <h3 className="bento-card-title">Плотность имеет значение.</h3>
                  <p className="bento-card-text">
                    100% тяжёлый хлопок — не просвечивает, держит форму после десятков стирок и
                    ощущается как премиальная база.
                  </p>
                </div>
              </div>
              <img
                src="/assets/editorial-cotton-350.png"
                alt="Фактура плотного хлопка 350 г/м² крупным планом"
                width={1024}
                height={1024}
                loading="lazy"
                className="bento-media-cover"
              />
            </article>

            <article className="bento-card bento-card-packaging">
              <div className="bento-media-wrap">
                <img
                  src="/assets/editorial-zipbag.png"
                  alt="Белая футболка в матовом фирменном зип-пакете"
                  width={1152}
                  height={928}
                  loading="lazy"
                  className="bento-media-cover"
                />
              </div>
              <div className="bento-card-body">
                <p className="eyebrow">УПАКОВКА</p>
                <h3 className="bento-card-title">Хороша до первого касания.</h3>
                <p className="bento-card-text">
                  Каждое изделие приходит в плотном матовом зип-пакете — приятно получить самому и
                  можно сразу дарить или раздавать команде.
                </p>
              </div>
            </article>

            <article className="bento-card bento-card-fit">
              <div className="bento-card-body" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <p className="eyebrow">ПОСАДКА</p>
                  <h3 className="bento-card-title">Лекало, которое ты искал(а).</h3>
                  <p className="bento-card-text">
                    Слегка удлинённый корпус и свободный рукав — тот самый boxy-силуэт. Один
                    выверенный крой и понятная таблица замеров в см, чтобы не гадать с размером.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ alignSelf: 'flex-start', marginTop: 12 }}
                  onClick={() => {
                    trackEvent('open_size_guide', { source: 'landing_fit_card' });
                    onOpenSizeGuide();
                  }}
                >
                  Подобрать размер по росту →
                </button>
              </div>
              <div className="bento-fit-photos">
                <img
                  src="/assets/editorial-fit-male.png"
                  alt="Белая boxy-футболка на мужской модели"
                  width={848}
                  height={1264}
                  loading="lazy"
                />
                <img
                  src="/assets/editorial-fit-female.png"
                  alt="Белая boxy-футболка на женской модели"
                  width={848}
                  height={1264}
                  loading="lazy"
                />
              </div>
            </article>

            <article className="bento-card bento-card-craft">
              <div className="bento-craft-photos">
                <img
                  src="/assets/editorial-collar.png"
                  alt="Плотный ворот футболки крупным планом"
                  width={1264}
                  height={848}
                  loading="lazy"
                />
                <img
                  src="/assets/editorial-hem.png"
                  alt="Чистая двойная строчка низа футболки"
                  width={1264}
                  height={848}
                  loading="lazy"
                />
              </div>
              <div className="bento-card-body">
                <p className="eyebrow">ДЕТАЛИ</p>
                <h3 className="bento-card-title">Продумана до строчки.</h3>
                <p className="bento-card-text">
                  Плотный ворот, который не идёт волнами, и аккуратная чистая линия низа. Печатаем
                  на груди, спине и обоих рукавах.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* STUDIO PRINT COLLECTION */}
      <section className="collection-section" id="prints-collection">
        <div className="container">
          <div className="section-header-row">
            <div className="section-header-stack">
              <p className="eyebrow">02 / КОЛЛЕКЦИЯ СТУДИИ</p>
              <h2 className="display-h2">Принт для старта</h2>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onOpenStudio('default')}
            >
              Открыть конструктор ↗
            </button>
          </div>

          <div className="collection-grid">
            {PRINTS.map((print) => (
              <button
                key={print.id}
                type="button"
                className="print-collection-card"
                onClick={() => {
                  trackEvent('click_collection_print', { printId: print.id });
                  onSelectCollectionPrint(print.id);
                }}
              >
                <div className="print-collection-art" style={{ backgroundColor: print.swatchBg }}>
                  <img src={print.cardSvg} alt={`Принт ${print.name}`} loading="lazy" />
                </div>
                <div className="print-collection-meta">
                  <span className="print-collection-name">{print.name} ↗</span>
                  <span className="print-collection-cat">{print.category}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 03 / WHOLESALE & B2B MERCH SECTION */}
      <section className="wholesale-section" id="wholesale-b2b">
        <div className="container">
          <div className="wholesale-bento">
            <div className="wholesale-copy">
              <p className="eyebrow" style={{ color: '#8FB0FF' }}>
                03 / ОПТ И МЕРЧ ОТ 5 ШТУК
              </p>
              <h2 className="display-h2" style={{ color: '#FFFFFF' }}>
                Мерч для команды, клуба или события за 2–4 дня
              </h2>
              <p className="bento-card-text" style={{ color: 'var(--text-on-dark-muted)', fontSize: 15.5 }}>
                Студенческие команды, кофейни, локальные бренды и хакатоны: закупаем плотные бланки
                350–460 г/м² и печатаем мини-тиражи от 5 до 500 штук без переписок с типографиями.
              </p>

              <div className="wholesale-tiers-list">
                <div className="wholesale-tier-chip">
                  <strong>5–14 шт.</strong>
                  <span>скидка −15%</span>
                </div>
                <div className="wholesale-tier-chip">
                  <strong>15–29 шт.</strong>
                  <span>скидка −22%</span>
                </div>
                <div className="wholesale-tier-chip is-best">
                  <strong>30+ шт.</strong>
                  <span>от 1 590 ₽ с принтом</span>
                </div>
              </div>
            </div>

            <div className="wholesale-calc-card">
              <div className="garment-toggle-grid">
                <button
                  type="button"
                  className={`garment-choice${b2bGarment === 'tee' ? ' active' : ''}`}
                  onClick={() => setB2bGarment('tee')}
                >
                  <span className="garment-choice-name">Футболка 350 г/м²</span>
                  <span className="garment-choice-price">от 1 590 ₽ с принтом</span>
                </button>
                <button
                  type="button"
                  className={`garment-choice${b2bGarment === 'hoodie' ? ' active' : ''}`}
                  onClick={() => setB2bGarment('hoodie')}
                >
                  <span className="garment-choice-name">Худи 460 г/м²</span>
                  <span className="garment-choice-price">от 3 190 ₽ с принтом</span>
                </button>
              </div>

              <div className="studio-control-group">
                <div className="studio-label-row">
                  <label htmlFor="landing-b2b-qty" className="studio-label">
                    Тираж партии
                  </label>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
                    {b2bQuote.qty} шт.
                  </strong>
                </div>
                <input
                  id="landing-b2b-qty"
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  value={b2bQty}
                  className="studio-range"
                  onChange={(e) => setB2bQty(Number(e.target.value))}
                />
              </div>

              <div className="studio-control-group">
                <span className="studio-label">Нанесение</span>
                <div className="preset-pills-row">
                  {(
                    [
                      ['none', 'Чистая база'],
                      ['one_side', 'Принт 1 сторона'],
                      ['two_sides', 'Грудь + спина'],
                    ] as [WholesalePrintPreset, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`mini-pill-btn${b2bPrint === key ? ' active' : ''}`}
                      onClick={() => setB2bPrint(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="service-radio-row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={b2bDesign}
                  onChange={(e) => setB2bDesign(e.target.checked)}
                />
                <span>Дизайн-пакет мерча под ключ (+{formatRub(SITE_CONFIG.prices.b2bDesignPackage)})</span>
              </label>

              <div className="wholesale-calc-result">
                <div>
                  <span className="tier-pill is-active">{b2bQuote.discountLabel}</span>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
                    <strong>{formatRub(b2bQuote.finalUnitPrice)} / шт.</strong>
                    {b2bQuote.savings > 0 ? ` · экономия ${formatRub(b2bQuote.savings)}` : ''}
                  </div>
                </div>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>
                  {formatRub(b2bQuote.total)}
                </strong>
              </div>

              <div className="wholesale-calc-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() =>
                    onOpenWholesaleStudio({
                      garmentId: b2bGarment,
                      qty: b2bQuote.qty,
                      printPreset: b2bPrint,
                      includeDesignPackage: b2bDesign,
                    })
                  }
                >
                  Собрать партию в конструкторе ↗
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() =>
                    onOpenWholesaleModal({
                      garmentId: b2bGarment,
                      qty: b2bQuote.qty,
                      printPreset: b2bPrint,
                      includeDesignPackage: b2bDesign,
                    })
                  }
                >
                  Быстрая заявка на опт в Telegram ↗
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="steps-section" id="how-it-works">
        <div className="container">
          <p className="eyebrow">04 / ОТ ИДЕИ ДО ВЕЩИ</p>
          <h2 className="display-h2" style={{ marginTop: 10 }}>
            Как это работает
          </h2>

          <div className="steps-grid">
            <div className="step-item">
              <span className="step-num">01</span>
              <h3 className="step-title">Выбираешь основу и ракурс</h3>
              <p className="step-desc">
                Белая футболка 350 г/м² (база {formatRub(SITE_CONFIG.prices.teeBase)}) или синее
                худи 460 г/м² ({formatRub(SITE_CONFIG.prices.hoodieBase)}). Доступны 4 ракурса:
                грудь, спина и оба рукава.
              </p>
            </div>
            <div className="step-item">
              <span className="step-num">02</span>
              <h3 className="step-title">Собираешь слои и видишь точную цену</h3>
              <p className="step-desc">
                Добавляй несколько картинок и надписей, крути и масштабируй их. Калькулятор
                показывает цену за каждую сторону и сразу применяет оптовую скидку от 5 штук.
              </p>
            </div>
            <div className="step-item">
              <span className="step-num">03</span>
              <h3 className="step-title">Подтверждаешь заказ в Telegram</h3>
              <p className="step-desc">
                После оформления откроется чат с менеджером и полной производственной спецификацией
                по размерам и слоям. Готовность за {SITE_CONFIG.productionLeadTime}.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
