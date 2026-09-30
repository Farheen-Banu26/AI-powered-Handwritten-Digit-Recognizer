import React, { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, Sparkles, XCircle, FileWarning } from 'lucide-react';

export default function ImageUploader({ onPredict, loading }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState(null);
  const fileInputRef = useRef(null);

  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

  const validateAndSetFile = (file) => {
    setFileError(null);
    if (!file) return;

    if (!allowedTypes.includes(file.type)) {
      setFileError('Invalid file format. Please select a PNG, JPG, JPEG, or WEBP image.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFileError('File size exceeds 10MB limit.');
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = () => {
    if (!selectedFile) return;
    onPredict(selectedFile, 'UPLOAD');
  };

  return (
    <div className="glass-panel" style={{ padding: '24px', width: '100%' }}>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UploadCloud size={20} color="var(--accent-cyan)" />
          Handwritten Image Upload
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Upload scanned documents, photos, or digital images containing handwritten numbers
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg, image/webp"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {/* Drag & Drop Area */}
      {!previewUrl ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${dragActive ? 'var(--primary)' : 'rgba(255, 255, 255, 0.15)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '40px 24px',
            textAlign: 'center',
            cursor: 'pointer',
            background: dragActive ? 'rgba(99, 102, 241, 0.08)' : 'rgba(0, 0, 0, 0.2)',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'rgba(6, 182, 212, 0.12)',
            color: 'var(--accent-cyan)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px auto'
          }}>
            <ImageIcon size={28} />
          </div>
          <p style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>
            Drag and drop your handwritten image here
          </p>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '6px' }}>
            or <span style={{ color: 'var(--accent-cyan)', textDecoration: 'underline' }}>browse from computer</span> (PNG, JPG, WEBP)
          </p>
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          <div style={{
            maxHeight: '260px',
            background: '#000',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid var(--bg-card-border)'
          }}>
            <img
              src={previewUrl}
              alt="Upload Preview"
              style={{ maxHeight: '260px', maxWidth: '100%', objectFit: 'contain' }}
            />
          </div>

          <button
            onClick={handleClear}
            className="btn btn-secondary"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              padding: '6px 12px',
              fontSize: '0.8rem',
              background: 'rgba(0, 0, 0, 0.7)'
            }}
          >
            <XCircle size={14} color="var(--accent-rose)" />
            <span>Change File</span>
          </button>
        </div>
      )}

      {/* Error Alert */}
      {fileError && (
        <div style={{
          marginTop: '12px',
          background: 'rgba(244, 63, 94, 0.1)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: 'var(--accent-rose)',
          fontSize: '0.85rem'
        }}>
          <FileWarning size={16} />
          <span>{fileError}</span>
        </div>
      )}

      {/* Submit Button */}
      {previewUrl && (
        <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="btn btn-primary"
            style={{ padding: '10px 24px' }}
            id="btn-predict-upload"
          >
            {loading ? (
              <>
                <div className="spin-animation" style={{ width: '16px', height: '16px', border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%' }} />
                <span>Processing Image...</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Recognize Uploaded Image</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
