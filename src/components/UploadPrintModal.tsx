import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ModalDialog } from './ModalDialog';
import { PRINT_MAP } from '../config/site';

export interface UploadedPrintPayload {
  dataUrl: string;
  fileName: string;
}

interface UploadPrintModalProps {
  open: boolean;
  onClose: () => void;
  onUploadFiles: (files: UploadedPrintPayload[]) => void;
  onUseDemoPrint: () => void;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_FILES_AT_ONCE = 6;

function readFileAsDataUrl(file: File): Promise<UploadedPrintPayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve({ dataUrl: reader.result, fileName: file.name });
      } else {
        reject(new Error('Не удалось прочитать файл'));
      }
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}

export function UploadPrintModal({
  open,
  onClose,
  onUploadFiles,
  onUseDemoPrint,
}: UploadPrintModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');

    const selected = Array.from(fileList).slice(0, MAX_FILES_AT_ONCE);
    const validFiles: File[] = [];

    for (const file of selected) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setErrorMsg(`Файл «${file.name}» пропущен — поддерживаются PNG, JPEG, SVG или WebP.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setErrorMsg(`Файл «${file.name}» больше 10 МБ — выберите изображение поменьше.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    try {
      const payloads = await Promise.all(validFiles.map(readFileAsDataUrl));
      onUploadFiles(payloads);
      onClose();
    } catch {
      setErrorMsg('Не удалось прочитать одно из изображений. Попробуйте снова.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    void processFiles(e.dataTransfer.files);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Загрузить свои принты"
      subtitle="Можно выбрать сразу несколько файлов — каждый добавится отдельным слоем на активную сторону."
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
        <strong style={{ fontSize: 16 }}>Нажмите или перетащите 1–6 изображений</strong>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          PNG, JPEG, SVG или WebP · до 10 МБ каждый
        </span>
        <input
          ref={inputRef}
          type="file"
          multiple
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
          Выбрать файлы с устройства ↑
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => {
            onUseDemoPrint();
            onClose();
          }}
        >
          Добавить демо-принт «{PRINT_MAP.sunset.name}» ↗
        </button>
      </div>

      <p className="field-hint">
        Файлы хранятся только в вашем браузере для предпросмотра. После оформления отправьте исходники
        менеджеру в Telegram для печати 300 DPI.
      </p>
    </ModalDialog>
  );
}
