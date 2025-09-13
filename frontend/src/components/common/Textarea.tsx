import React from 'react';
import '../../styles/components/Textarea.css';

interface TextareaProps {
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  className?: string;
  rows?: number;
}

const Textarea = ({
  value,
  onChange,
  placeholder,
  label,
  required = false,
  className = '',
  rows = 3
}: TextareaProps) => {
  return (
    <div className={`textarea-group ${className}`}>
      {label && (
        <label className="textarea-label">
          {label}
          {required && <span className="required-asterisk">*</span>}
        </label>
      )}
      <textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="textarea-field"
        rows={rows}
      />
    </div>
  );
};

export default Textarea;
