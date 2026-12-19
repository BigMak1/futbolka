import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ModalDialog } from './ModalDialog';
import { PRINT_MAP } from '../config/site';

interface UploadPrintModalProps {
  open: boolean;
  onClose: () => void;
  onUploadFile: (dataUrl: string, fileName: string) => void;
  onUseDemoPrint: () => void;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function UploadPrintModal({
  open,
  onClose,
  onUploadFile,
  onUseDemoPrint,
}: UploadPrintModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const processFile = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrorMsg('Поддерживаются файлы PNG, JPEG, SVG или WebP.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setErrorMsg('Файл слишком большой — выберите изображение до 10 МБ.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadFile(reader.result, file.name);
        onClose();
      }
    };
    reader.onerror = () => {
      setErrorMsg('Не удалось прочитать файл. Попробуйте другое изображение.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    processFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Свой принт"
      subtitle="Загрузите логотип, арт или мем — изображение сразу появится на макете футболки или худи."
    >
      <div
        className={`upload-dropzone${isDragOver ? ' dragover' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        <span className="upload-arrow" aria-hidden="true">
          ↑
        </span>
        <strong style={{ fontSize: 16 }}>Нажмите или перетащите файл сюда</strong>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          PNG, JPEG, SVG или WebP · до 10 МБ
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/svg+xml,image/webp"
          className="visually-hidden"
          onChange={handleFileChange}
        />
      </div>

      {errorMsg && (
        <p className="field-error" role="alert">
          {errorMsg}
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => inputRef.current?.click()}
        >
          Выбрать файл с устройства ↑
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => {
            onUseDemoPrint();
            onClose();
          }}
        >
          Попробовать демо-принт «{PRINT_MAP.sunset.name}» ↗
        </button>
      </div>

      <p className="field-hint">
        Файл хранится только в вашем браузере для предпросмотра. При оформлении заказа отправьте исходник менеджеру в Telegram, чтобы напечатать его в 300 DPI.
      </p>
    </ModalDialog>
  );
}
