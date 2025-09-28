import React, { useState } from 'react';
import '../../styles/components/FileUpload.css';

interface FileUploadProps {
  onFileSelect?: (file: File | null) => void;
  accept?: string;
  label?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
}

const FileUpload = ({
  onFileSelect,
  accept = 'image/*',
  label,
  required = false,
  className = '',
  placeholder = '첨부할 파일 이미지 등을 끌어다 놓으세요.'
}: FileUploadProps) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      onFileSelect?.(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      onFileSelect?.(file);
    }
  };

  return (
    <div className={`file-upload-group ${className}`}>
      {label && (
        <label className="file-upload-label">
          {label}
          {required && <span className="required-asterisk">*</span>}
        </label>
      )}
      <div 
        className={`file-upload-area ${dragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept={accept}
          onChange={handleFileInput}
          className="file-input"
        />
        <div className="file-upload-content">
          {selectedFile ? (
            <div className="file-preview">
              <img 
                src={URL.createObjectURL(selectedFile)} 
                alt="Preview" 
                className="preview-image"
              />
              <p className="file-name">{selectedFile.name}</p>
            </div>
          ) : (
            <p className="upload-text">{placeholder}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
