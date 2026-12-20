'use client';

import { useRef, useState } from 'react';
import { ProgressBar } from 'react-bootstrap';
import { BsCloudUpload, BsFolder2Open, BsImage, BsTrash, BsPlayCircle } from 'react-icons/bs';
import toast from 'react-hot-toast';
import MediaPicker, { ACCEPT_IMAGES, ACCEPT_VIDEOS, uploadFiles, validateFiles } from './MediaPicker';

export default function ImageField({
  value,
  onChange,
  folder = 'general',
  square,
  kind = 'image',
  invalid,
  id,
}: {
  value?: string | null;
  onChange: (url: string | null, meta?: { width: number | null; height: number | null }) => void;
  folder?: string;
  square?: boolean;
  kind?: 'image' | 'video';
  invalid?: boolean;
  id?: string;
}) {
  const [picker, setPicker] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (list: FileList | File[]) => {
    const files = validateFiles(Array.from(list), kind);
    if (!files.length) return;
    try {
      setProgress(0);
      const [m] = await uploadFiles([files[0]!], folder, setProgress);
      onChange(m!.url, { width: m!.width, height: m!.height });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="image-field">
      <div
        className={`preview ${square ? 'square' : ''} ${drag ? 'dragging' : ''} ${invalid ? 'border-danger' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void upload(e.dataTransfer.files); }}
      >
        {value ? (
          kind === 'video' ? (
            <video src={value} controls style={{ width: '100%', height: '100%' }} />
          ) : (
            <img src={value} alt="Selected" />
          )
        ) : (
          <div className="text-center small p-3">
            {kind === 'video' ? <BsPlayCircle size={30} /> : <BsImage size={30} />}
            <div className="mt-1">Drag & drop, upload or choose from library</div>
          </div>
        )}
        {value && (
          <div className="preview-actions">
            <button type="button" className="btn btn-sm btn-light rounded-circle p-0" style={{ width: 32, height: 32 }} onClick={() => onChange(null)} aria-label="Remove">
              <BsTrash className="text-danger" />
            </button>
          </div>
        )}
      </div>
      {progress !== null && <ProgressBar now={progress} className="mt-2" style={{ height: 6 }} />}
      <div className="d-flex gap-2 mt-2">
        <button id={id} type="button" className="btn btn-sm btn-outline-primary" onClick={() => input.current?.click()} disabled={progress !== null}>
          <BsCloudUpload /> Upload
        </button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPicker(true)}>
          <BsFolder2Open /> Library
        </button>
      </div>
      <input ref={input} type="file" hidden accept={kind === 'video' ? ACCEPT_VIDEOS : ACCEPT_IMAGES} onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ''; }} />
      <MediaPicker show={picker} onHide={() => setPicker(false)} kind={kind} folder={folder} onSelect={(m) => onChange(m.url, { width: m.width, height: m.height })} />
    </div>
  );
}
