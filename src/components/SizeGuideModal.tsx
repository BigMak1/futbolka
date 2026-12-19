import { useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { SIZE_CHART, recommendSizeByHeight } from '../config/site';
import type { GarmentId, SizeCode } from '../types/store';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  garmentId: GarmentId;
  selectedSize: SizeCode;
  onApplySize?: (size: SizeCode) => void;
}

export function SizeGuideModal({
  open,
  onClose,
  garmentId,
  selectedSize,
  onApplySize,
}: SizeGuideModalProps) {
  const [heightCm, setHeightCm] = useState(176);
  const [preferLoose, setPreferLoose] = useState(false);

  const recommended = recommendSizeByHeight(heightCm, preferLoose);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Таблица замеров и подбор"
      subtitle="Сравните ширину и длину со своей любимой свободной вещью — boxy-силуэт прощает ±3 см."
      wide
    >
      <div className="size-recommender">
        <div className="size-rec-controls">
          <div style={{ flex: '1 1 220px' }}>
            <div className="studio-label-row" style={{ marginBottom: 6 }}>
              <label htmlFor="height-slider" className="studio-label">
                Ваш рост
              </label>
              <strong>{heightCm} см</strong>
            </div>
            <input
              id="height-slider"
              type="range"
              min={154}
              max={198}
              value={heightCm}
              className="studio-range"
              onChange={(e) => setHeightCm(Number(e.target.value))}
            />
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 500, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={preferLoose}
              onChange={(e) => setPreferLoose(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: 'var(--accent-blue)' }}
            />
            Люблю посадку свободнее
          </label>
        </div>

        <div className="size-rec-result">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>Рекомендуемый размер:</span>
            <span className="size-rec-pill">{recommended}</span>
          </div>

          {onApplySize && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onApplySize(recommended);
                onClose();
              }}
            >
              Выбрать размер {recommended}
            </button>
          )}
        </div>
      </div>

      <div className="size-table-wrap">
        <table className="size-table">
          <thead>
            <tr>
              <th>Размер</th>
              <th>Рост</th>
              <th>Ширина груди</th>
              <th>Длина по спинке</th>
              <th>{garmentId === 'hoodie' ? 'Рукав худи' : 'Рукав от ворота'}</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_CHART.map((row) => {
              const isRec = row.size === recommended;
              const isCur = row.size === selectedSize;
              return (
                <tr key={row.size} className={isRec ? 'is-recommended' : undefined}>
                  <td>
                    {row.size}
                    {isCur ? ' · выбран' : ''}
                  </td>
                  <td>{row.heightRange}</td>
                  <td>{row.chestCm} см</td>
                  <td>{row.lengthCm} см</td>
                  <td>{garmentId === 'hoodie' ? `${row.sleeveHoodieCm} см` : `${row.sleeveTeeCm} см`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="field-hint">
        Если берёте в подарок и сомневаетесь между двумя размерами — выбирайте больший: тяжёлый хлопок 350 г/м² держит форму и отлично смотрится в свободном силуэте.
      </p>
    </ModalDialog>
  );
}
