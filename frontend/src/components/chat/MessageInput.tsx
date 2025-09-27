import React, { useState, useRef } from 'react';
import { Send, Paperclip, Image } from 'lucide-react';
import '../../styles/chat/MessageInput.css';

interface MessageInputProps {
  onSendMessage: (content: string, messageType?: 'TEXT' | 'FILE') => void;
  onSendFile?: (file: File) => void;
  disabled?: boolean;
}

const MessageInput: React.FC<MessageInputProps> = ({
  onSendMessage,
  onSendFile,
  disabled = false
}) => {
  const [message, setMessage] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
      adjustTextareaHeight();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('파일 선택됨:', file);
    console.log('onSendFile 함수 존재 여부:', !!onSendFile);

    if (file && onSendFile) {
      console.log('파일 전송 시작:', file.name, file.size, file.type);
      onSendFile(file);
      // 파일 입력 초기화
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } else {
      if (!file) console.warn('파일이 선택되지 않음');
      if (!onSendFile) console.warn('onSendFile 함수가 없음');
    }
  };

  const handleFileButtonClick = () => {
    fileInputRef.current?.click();
  };

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = 'auto';
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    adjustTextareaHeight();
  };

  return (
    <div className="message-input-container">
      <form onSubmit={handleSubmit} className="message-input-form">
        <div className="input-actions">
          <button
            type="button"
            className="action-button file-button"
            onClick={handleFileButtonClick}
            disabled={disabled}
          >
            <Paperclip size={20} />
          </button>

          <button
            type="button"
            className="action-button image-button"
            onClick={handleFileButtonClick}
            disabled={disabled}
          >
            <Image size={20} />
          </button>
        </div>

        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={() => setIsComposing(false)}
            placeholder="메시지를 입력하세요..."
            className="message-textarea"
            disabled={disabled}
            rows={1}
          />
        </div>

        <button
          type="submit"
          className={`send-button ${message.trim() ? 'active' : ''}`}
          disabled={!message.trim() || disabled}
        >
          <Send size={20} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
          accept="image/*,.pdf,.doc,.docx,.txt"
        />
      </form>
    </div>
  );
};

export default MessageInput;