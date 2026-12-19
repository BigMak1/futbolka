import { useState } from 'react';
import { PRINTS, SITE_CONFIG, formatRub } from '../config/site';
import { trackEvent } from '../lib/analytics';
import type { PrintTemplateId } from '../types/store';

interface LandingViewProps {
  onOpenStudio: (preset?: 'default' | 'pure-base') => void;
  onSelectCollectionPrint: (templateId: PrintTemplateId) => void;
  onOpenSizeGuide: () => void;
}

type HeroPreviewKey = 'orbit' | 'bloom' | 'wave' | 'none';

const HERO_PREVIEW_OPTIONS: { key: HeroPreviewKey; label: string; tag: string; svg?: string }[] = [
  { key: 'orbit', label: 'Орбита', tag: 'ОБРАЗЕЦ / ОРБИТА', svg: '/assets/print-orbit-hero.svg' },
  { key: 'bloom', label: 'Цветение', tag: 'ОБРАЗЕЦ / ЦВЕТЕНИЕ', svg: '/assets/print-bloom-card.svg' },
  { key: 'wave', label: 'Волна', tag: 'ОБРАЗЕЦ / ВОЛНА', svg: '/assets/print-wave-card.svg' },
  { key: 'none', label: 'Чистая база', tag: 'БАЗА / БЕЗ ПРИНТА' },
];

export function LandingView({
  onOpenStudio,
  onSelectCollectionPrint,
  onOpenSizeGuide,
}: LandingViewProps) {
  const [heroPreview, setHeroPreview] = useState<HeroPreviewKey>('orbit');
  const activeHero =
    HERO_PREVIEW_OPTIONS.find((item) => item.key === heroPreview) || HERO_PREVIEW_OPTIONS[0];

  return (
    <>
      {/* 01 / HERO */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              ОНЛАЙН-СТУДИЯ ПЕЧАТИ И БАЗОВЫЙ ГАРДЕРОБ
            </p>

            <h1 className="display-h1">
              Твоя вещь.
              <br />
              Твой принт.
            </h1>

            <p className="lead-copy" style={{ maxWidth: 480 }}>
              Плотные белые футболки 350 г/м² и худи, которые не перепутаешь с чужими. Бери как
              чистую базу без лишних деталей или добавь принт за пару минут.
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
                Взять чистую базу
              </button>
            </div>

            <div className="hero-meta">
              <span className="hero-meta-price">ОТ {formatRub(SITE_CONFIG.prices.tee)}</span>
              <span className="hero-meta-note">
                / 350 Г/М² ХЛОПОК · ПЕЧАТЬ И ЗИП-ПАКЕТ ОТ 1 ШТУКИ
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
          <span>01 / ВЫБЕРИ ОСНОВУ</span>
          <span className="blue-strip-star" aria-hidden="true">
            ✦
          </span>
          <span>02 / ОСТАВЬ ЧИСТОЙ ИЛИ ДОБАВЬ ПРИНТ</span>
          <span className="blue-strip-star" aria-hidden="true">
            ✦
          </span>
          <span>03 / ПРИМЕРЬ ПО ЗАМЕРАМ И ЗАКАЖИ</span>
        </div>
      </div>

      {/* EDITORIAL BENTO — BASE QUALITY (350 g/m², Boxy Fit, Craft, Zip-bag) */}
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
              Выбрать базу без принта ↗
            </button>
          </div>

          <div className="bento-grid">
            {/* Card 1: 350 g/m2 Heavy Cotton (Dark Accent) */}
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

            {/* Card 2: Matte Zip-bag Packaging */}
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
                  можно сразу дарить.
                </p>
              </div>
            </article>

            {/* Card 3: Boxy Fit + Size Guide */}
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

            {/* Card 4: Collar & Hem Craft */}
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
                  Плотный ворот, который не идёт волнами, и аккуратная чистая линия низа. Стойкая
                  DTF-печать выдерживает десятки стирок.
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

      {/* HOW IT WORKS */}
      <section className="steps-section" id="how-it-works">
        <div className="container">
          <p className="eyebrow">03 / ОТ ИДЕИ ДО ВЕЩИ</p>
          <h2 className="display-h2" style={{ marginTop: 10 }}>
            Как это работает
          </h2>

          <div className="steps-grid">
            <div className="step-item">
              <span className="step-num">01</span>
              <h3 className="step-title">Выбираешь основу</h3>
              <p className="step-desc">
                Белая футболка 350 г/м² ({formatRub(SITE_CONFIG.prices.tee)}) или синее худи 460
                г/м² ({formatRub(SITE_CONFIG.prices.hoodie)}). Размеры от S до XL с подбором по
                росту.
              </p>
            </div>
            <div className="step-item">
              <span className="step-num">02</span>
              <h3 className="step-title">Добавляешь принт или берёшь базу</h3>
              <p className="step-desc">
                Выбери графику из коллекции, загрузи своё изображение или оставь вещь чистой без
                принта. При желании дизайнер доработает макет за +{SITE_CONFIG.prices.designerHelp}{' '}
                ₽.
              </p>
            </div>
            <div className="step-item">
              <span className="step-num">03</span>
              <h3 className="step-title">Подтверждаешь заказ в Telegram</h3>
              <p className="step-desc">
                Проверь предпросмотр и оформи заявку — сразу откроется чат с менеджером и готовым
                описанием заказа. Готовность за {SITE_CONFIG.productionLeadTime}.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
