import React, { useEffect, useMemo, useRef, useState } from 'react';
import { UploadCloud, FileText, Image as ImageIcon, X, CheckCircle2, RefreshCw, ExternalLink, Images } from 'lucide-react';

const fmtSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const hintFor = (accept = '') => {
  const parts = [];
  if (accept.includes('image')) parts.push('Image');
  if (accept.includes('pdf')) parts.push('PDF');
  return parts.length ? parts.join(' / ') : 'Any file';
};

const isImg = (file) => file?.type?.startsWith('image/');
const isPdfUrl = (u = '') => /\.pdf(\?.*)?$/i.test(u);

function Thumb({ src, pdf, size = 26 }) {
  const box = { width: size, height: size };
  if (src && !pdf) return <img src={src} alt="" style={box} className="shrink-0 rounded-lg border border-slate-200 bg-white object-cover" />;
  return (
    <span style={box} className="grid shrink-0 place-items-center rounded-lg bg-[#173567]/[.08] text-[#173567]">
      {pdf ? <FileText className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
    </span>
  );
}

/**
 * Drop-in replacement for <input type="file">.
 *  - onChange receives the same shape of event ({ target: { files } }), so existing handlers keep working
 *  - existing: { url, name } shows an already-saved file with a "Saved" badge
 */
export default function FileField({ accept, multiple = false, onChange, existing, hint, className = '', disabled = false }) {
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [drag, setDrag] = useState(false);

  const previews = useMemo(() => files.map((f) => (isImg(f) ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => u && URL.revokeObjectURL(u)), [previews]);

  const emit = (list) => {
    setFiles(list);
    onChange?.({ target: { files: list, value: '' }, currentTarget: { files: list } });
  };
  const pick = (e) => emit(Array.from(e.target.files || []));
  const clear = (e) => { e.stopPropagation(); if (inputRef.current) inputRef.current.value = ''; emit([]); };
  const open = () => !disabled && inputRef.current?.click();
  const onDrop = (e) => {
    e.preventDefault(); setDrag(false);
    if (disabled) return;
    const dropped = Array.from(e.dataTransfer?.files || []);
    if (dropped.length) emit(multiple ? dropped : dropped.slice(0, 1));
  };

  const shell = 'group relative flex min-h-[36px] w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-1 text-left transition';
  const drop = {
    onDragOver: (e) => { e.preventDefault(); if (!drag) setDrag(true); },
    onDragLeave: () => setDrag(false),
    onDrop,
  };

  let body;
  if (files.length) {
    const first = files[0];
    const total = files.reduce((n, f) => n + f.size, 0);
    body = (
      <div role="button" tabIndex={0} onClick={(e) => { e.preventDefault(); open(); }} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open()} {...drop}
        className={`${shell} border border-[#0e8a85]/35 bg-[#0e8a85]/[.06] hover:border-[#0e8a85]`}>
        {files.length > 1
          ? <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg bg-[#0e8a85]/15 text-[#0e8a85]"><Images className="h-4 w-4" /></span>
          : <Thumb src={previews[0]} pdf={!isImg(first)} />}
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[12px] font-bold text-slate-800" title={first.name}>
            {files.length > 1 ? `${files.length} files selected` : first.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[10.5px] font-semibold text-[#0e8a85]">
            <CheckCircle2 className="h-3 w-3" />
            <span>{files.length > 1 ? `${fmtSize(total)} total` : fmtSize(first.size)} · Ready to upload</span>
          </div>
        </div>
        <span className="hidden items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-bold text-slate-500 transition group-hover:bg-white group-hover:text-[#173567] sm:inline-flex"><RefreshCw className="h-3 w-3" />Change</span>
        <button type="button" onClick={clear} aria-label="Remove file" className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><X className="h-3.5 w-3.5" /></button>
      </div>
    );
  } else if (existing?.url) {
    body = (
      <div role="button" tabIndex={0} onClick={(e) => { e.preventDefault(); open(); }} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open()} {...drop}
        className={`${shell} border border-slate-200 bg-white hover:border-[#0e8a85]`}>
        <Thumb src={existing.url} pdf={isPdfUrl(existing.url)} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[12px] font-bold text-slate-800">{existing.name || (isPdfUrl(existing.url) ? 'Saved document' : 'Saved image')}</div>
          <div className="mt-0.5 text-[10.5px] font-semibold text-slate-400">Saved · click to replace</div>
        </div>
        <a href={existing.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-bold text-[#173567] transition hover:bg-[#173567]/10"><ExternalLink className="h-3 w-3" />View</a>
      </div>
    );
  } else {
    body = (
      <div role="button" tabIndex={0} onClick={(e) => { e.preventDefault(); open(); }} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open()} {...drop}
        className={`${shell} border border-dashed ${drag ? 'border-[#0e8a85] bg-[#0e8a85]/10' : 'border-slate-300 bg-white hover:border-[#0e8a85] hover:bg-[#0e8a85]/[.04]'}`}>
        <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg transition ${drag ? 'bg-[#0e8a85] text-white' : 'bg-[#0e8a85]/10 text-[#0e8a85] group-hover:bg-[#0e8a85] group-hover:text-white'}`}><UploadCloud className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[12px] font-bold text-slate-700">{drag ? 'Drop to upload' : <>Choose {multiple ? 'files' : 'a file'} <span className="font-medium text-slate-400">or drag &amp; drop</span></>}</div>
          <div className="mt-0.5 truncate text-[10.5px] font-medium text-slate-400">{hint || hintFor(accept)}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${disabled ? 'opacity-60' : ''} ${className}`}>
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={pick} className="hidden" />
      {body}
    </div>
  );
}
