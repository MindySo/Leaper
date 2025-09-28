import React from 'react';
import '../../styles/components/Input.css';

interface InputProps {
  type?: 'text' | 'email' | 'password' | 'date';
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  className?: string;
  id?: string;
  min?: string;
  max?: string;
  maxLength?: number;
}

const Input = ({
  type = 'text',
  value,
  onChange,
  placeholder,
  label,
  required = false,
  className = '',
  id,
  min,
  max,
  maxLength
}: InputProps) => {
  return (
    <div className={`input-group ${className}`}>
      {label && (
        <label className="input-label">
          {label}
          {required && <span className="required-asterisk">*</span>}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="input-field"
        id={id}
        min={min}
        max={max}
        maxLength={maxLength}
      />
    </div>
  );
};

export default Input;
