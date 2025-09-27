import React, { useEffect, useRef } from 'react';
import type { Message, UserRole } from '../../types/chat';
import '../../styles/chat/MessageList.css';

interface MessageListProps {
  messages: Message[];
  currentUserId: number;
  currentUserRole: UserRole;
  onLoadMore?: () => void;
  isLoading?: boolean;
}

const MessageList: React.FC<MessageListProps> = ({
  messages,
  currentUserId,
  currentUserRole,
  onLoadMore,
  isLoading = false
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // 새 메시지가 오면 스크롤을 맨 아래로
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = () => {
    return new Date().toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isMyMessage = (message: Message) => {
    return message.senderId === currentUserId && message.userRole === currentUserRole;
  };

  const renderMessage = (message: Message) => {
    const isMine = isMyMessage(message);
    const isSystemMessage = message.senderId === 0; // 시스템 메시지 체크

    // 시스템 메시지인 경우 다른 스타일로 렌더링
    if (isSystemMessage) {
      return (
        <div key={message.id} className="message-wrapper system-message">
          <div className="system-message-content">
            <div className="system-message-bubble">
              <p className="system-message-text">{message.content}</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div key={message.id} className={`message-wrapper ${isMine ? 'my-message' : 'partner-message'}`}>
        {!isMine && (
          <div className="message-avatar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
        )}

        <div className="message-content">
          <div className={`message-bubble ${isMine ? 'my-bubble' : 'partner-bubble'}`}>
            {message.messageType === 'TEXT' && (
              <p className="message-text">{message.content}</p>
            )}

            {message.messageType === 'IMAGE' && (
              <div className="message-image">
                <img src={message.content || undefined} alt={message.fileName || undefined} />
                <p className="file-info">{message.fileName}</p>
              </div>
            )}

            {message.messageType === 'FILE' && (
              <div className="message-file">
                <div className="file-icon">📎</div>
                <div className="file-details">
                  <p className="file-name">{message.fileName}</p>
                  <p className="file-size">{message.fileSize ? `${(message.fileSize / 1024).toFixed(1)}KB` : ''}</p>
                </div>
              </div>
            )}
          </div>

          <div className="message-time">
            {formatTime(message.createdAt)}
          </div>
        </div>

        {isMine && (
          <div className="message-avatar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="message-list" ref={messagesContainerRef}>
      {/* 날짜 구분선 */}
      <div className="date-divider">
        <span>{formatDate()}</span>
      </div>

      {isLoading && (
        <div className="loading-indicator">
          <span>메시지를 불러오는 중...</span>
        </div>
      )}

      {/* 메시지 목록 */}
      <div className="messages">
        {messages.map(renderMessage)}
      </div>

      {/* 스크롤 기준점 */}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;