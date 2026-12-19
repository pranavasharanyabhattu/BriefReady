import React, { useRef, useState } from 'react';
import { FileText, FileType, FileSpreadsheet, UploadCloud, FolderOpen, Loader2, X, AlertCircle } from 'lucide-react';
import { SUPPORTED_FILE_TYPES } from '../lib/fileExtractor';
const KIND_META = {
  pdf: {
    title: 'Drop a PDF document here',
    subtitle: 'Client briefs, RFPs, or requirements PDFs (max 10 MB)',
    badge: 'PDF',
    Icon: FileType
  },
  docx: {
    title: 'Drop a Word (.docx) document here',
    subtitle: 'Microsoft Word project scopes or specs (max 10 MB)',
    badge: 'DOCX',
    Icon: FileSpreadsheet
  },
  txt: {
    title: 'Drop a Text (.txt) file here',
    subtitle: 'Plain text emails, meeting notes, or chat exports (max 10 MB)',
    badge: 'TXT',
    Icon: FileText
  }
};
export default function FileDropzone({
  mode,
  uploadedFile,
  isExtracting,
  extractError,
  onFileSelected,
  onRemoveFile,
  onDismissError,
  disabled
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const typeConfig = SUPPORTED_FILE_TYPES[mode] || SUPPORTED_FILE_TYPES.pdf;
  const meta = KIND_META[mode] || KIND_META.pdf;
  const KindIcon = meta.Icon;
  const openFileBrowser = () => {
    if (disabled || isExtracting) return;
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.click();
    }
  };
  const handleFileInputChange = e => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };
  const handleDragEnter = e => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isExtracting) {
      setIsDragging(true);
    }
  };
  const handleDragOver = e => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isExtracting && !isDragging) {
      setIsDragging(true);
    }
  };
  const handleDragLeave = e => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragging(false);
  };
  const handleDrop = e => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled || isExtracting) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };
  const handleDropzoneKeyDown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openFileBrowser();
    }
  };
  return <div className="upload-area">
      <input ref={inputRef} type="file" accept={typeConfig.accept} className="sr-only" aria-label={`Choose ${typeConfig.label} file`} onChange={handleFileInputChange} />

      {!uploadedFile ? <div role="button" tabIndex={disabled || isExtracting ? -1 : 0} aria-label={`${meta.title}. Press Enter or Space to browse files.`} aria-disabled={disabled || isExtracting} className={`dropzone ${isDragging ? 'dropzone--active' : ''} ${isExtracting ? 'dropzone--loading' : ''}`} onDragEnter={handleDragEnter} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={openFileBrowser} onKeyDown={handleDropzoneKeyDown}>
          {isExtracting ? <div className="dropzone-loading-state" role="status" aria-live="polite">
              <div className="dropzone-icon-wrap dropzone-icon-wrap--loading">
                <Loader2 size={24} className="spin" aria-hidden="true" />
              </div>
              <div className="dropzone-copy">
                <strong className="dropzone-title">
                  Extracting text in your browser...
                </strong>
                <span className="dropzone-subtitle">
                  The file is read in your browser and is not uploaded. Only its text is sent for analysis.
                </span>
              </div>
            </div> : <>
              <div className="dropzone-icon-wrap" aria-hidden="true">
                {isDragging ? <UploadCloud size={24} /> : <KindIcon size={24} />}
              </div>

              <div className="dropzone-copy">
                <strong className="dropzone-title">
                  {isDragging ? 'Release to extract text' : meta.title}
                </strong>
                <span className="dropzone-subtitle">{meta.subtitle}</span>
              </div>

              <button type="button" className="btn btn-secondary btn-sm dropzone-browse-btn" onClick={e => {
          e.stopPropagation();
          openFileBrowser();
        }} disabled={disabled || isExtracting}>
                <FolderOpen size={15} aria-hidden="true" />
                <span>Browse files</span>
              </button>
            </>}
        </div> : <div className={`uploaded-file-card ${isDragging ? 'uploaded-file-card--drag' : ''}`} onDragEnter={handleDragEnter} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
          <div className="uploaded-file-info">
            <div className="uploaded-file-icon" aria-hidden="true">
              <KindIcon size={20} />
            </div>
            <div className="uploaded-file-meta">
              <div className="uploaded-file-name-row">
                <span className="uploaded-file-name" title={uploadedFile.name}>
                  {uploadedFile.name}
                </span>
                <span className="file-type-badge">
                  {(uploadedFile.kind || mode).toUpperCase()}
                </span>
              </div>
              <div className="uploaded-file-submeta">
                <span>{uploadedFile.formattedSize}</span>
                {uploadedFile.pageCount ? <span>
                    · {uploadedFile.pageCount}{' '}
                    {uploadedFile.pageCount === 1 ? 'page' : 'pages'}
                  </span> : null}
                <span>· Text extracted locally</span>
              </div>
            </div>
          </div>

          <div className="uploaded-file-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={openFileBrowser} disabled={disabled || isExtracting}>
              <FolderOpen size={14} aria-hidden="true" />
              <span>Replace</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm btn-remove-file" onClick={onRemoveFile} disabled={disabled || isExtracting} aria-label={`Remove ${uploadedFile.name}`}>
              <X size={15} aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        </div>}

      {extractError && <div className="alert-box alert-box--error" role="alert">
          <AlertCircle size={17} style={{
        flexShrink: 0,
        marginTop: '2px'
      }} aria-hidden="true" />
          <div style={{
        flex: 1
      }}>
            <strong>Could not extract document</strong>
            <p style={{
          marginTop: '2px'
        }}>{extractError}</p>
          </div>
          {onDismissError && <button type="button" className="btn-icon" onClick={onDismissError} aria-label="Dismiss file error" title="Dismiss">
              <X size={15} aria-hidden="true" />
            </button>}
        </div>}
    </div>;
}
