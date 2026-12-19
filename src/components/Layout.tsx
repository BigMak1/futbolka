import type { ReactNode } from 'react';
import { SITE_CONFIG } from '../config/site';
import type { AppView } from '../types/store';

interface LayoutProps {
  view: AppView;
  cartCount: number;
  onNavigate: (view: AppView) => void;
  onOpenStudio: (preset?: 'default' | 'pure-base') => void;
  onOpenAnalytics: () => void;
  children: ReactNode;
}

export function Layout({
  view,
  cartCount,
  onNavigate,
  onOpenStudio,
  onOpenAnalytics,
  children,
}: LayoutProps) {
  const stepLabel =
    view === 'studio'
      ? 'СТУДИЯ ПЕЧАТИ  /  01'
      : view === 'cart'
        ? '01  КОНСТРУКТОР   /   02  КОРЗИНА'
        : view === 'checkout'
          ? '02  КОРЗИНА   /   03  ОФОРМЛЕНИЕ'
          : view === 'success'
            ? '03  ОФОРМЛЕНИЕ   /   ГОТОВО'
            : null;

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => onNavigate('landing')}
            aria-label="futbolka® — на главную"
          >
            {SITE_CONFIG.brandName}
          </button>

          {view === 'landing' ? (
            <nav className="nav-links" aria-label="Основная навигация">
              <button type="button" className="nav-link" onClick={() => onOpenStudio('default')}>
                Конструктор
              </button>
              <a href="#base-editorial" className="nav-link">
                База 350 г/м²
              </a>
              <a href="#prints-collection" className="nav-link">
                Принты
              </a>
              <a href="#wholesale-b2b" className="nav-link">
                Мерч и опт
              </a>
              <a href="#how-it-works" className="nav-link">
                Как это работает
              </a>
            </nav>
          ) : (
            <span className="nav-step-indicator">{stepLabel}</span>
          )}

          {view === 'cart' ? (
            <button
              type="button"
              className="btn btn-secondary cart-btn"
              onClick={() => onOpenStudio('default')}
            >
              К конструктору ↗
            </button>
          ) : view === 'checkout' ? (
            <button
              type="button"
              className="btn btn-secondary cart-btn"
              onClick={() => onNavigate('cart')}
            >
              К корзине ↗
            </button>
          ) : view === 'success' ? (
            <button
              type="button"
              className="btn btn-secondary cart-btn"
              onClick={() => onNavigate('landing')}
            >
              На главную ↗
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary cart-btn"
              onClick={() => onNavigate('cart')}
            >
              Корзина
              {cartCount > 0 ? <span className="cart-badge">{cartCount}</span> : null}
              <span aria-hidden="true">↗</span>
            </button>
          )}
        </div>
      </header>

      <main className="app-main">{children}</main>

      <footer className="site-footer">
        <div className="container">
          {view === 'landing' ? (
            <div className="footer-landing">
              <div>
                <p className="footer-brand">{SITE_CONFIG.brandName}</p>
                <p className="footer-tagline">
                  Плотный хлопок 350 г/м², кастомные принты и мерч от 5 штук.
                </p>
              </div>
              <div className="footer-actions">
                <button type="button" className="footer-metrics-btn" onClick={onOpenAnalytics}>
                  Метрики MVP
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onOpenStudio('default')}
                >
                  Собрать свой дизайн ↗
                </button>
              </div>
            </div>
          ) : (
            <div className="footer-compact">
              <span>FUTBOLKA®  /  СТУДИЯ ПЕЧАТИ</span>
              <div className="footer-actions">
                <button type="button" className="footer-metrics-btn" onClick={onOpenAnalytics}>
                  Метрики MVP
                </button>
                <span className="footer-muted">
                  {view === 'studio'
                    ? '01 КОНСТРУКТОР  /  02 КОРЗИНА  /  03 ОФОРМЛЕНИЕ'
                    : 'ОДЕЖДА С ТВОИМ ХАРАКТЕРОМ'}
                </span>
              </div>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
