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

  const isMyMessage = (message: Message) => {
    return message.senderId === currentUserId && message.userRole === currentUserRole;
  };

  const renderMessage = (message: Message) => {
    const isMine = isMyMessage(message);

    return (
      <div key={message.id} className={`message-wrapper ${isMine ? 'my-message' : 'partner-message'}`}>
        {!isMine && (
          <div className="message-avatar">
            <div className="avatar-placeholder">상</div>
          </div>
        )}

        <div className="message-content">
          <div className={`message-bubble ${isMine ? 'my-bubble' : 'partner-bubble'}`}>
            {message.messageType === 'TEXT' && (
              <p className="message-text">{message.content}</p>
            )}

            {message.messageType === 'IMAGE' && (
              <div className="message-image">
                <img src={message.content} alt={message.fileName} />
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
            <div className="avatar-placeholder">나</div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="message-list" ref={messagesContainerRef}>
      {/* 날짜 구분선 */}
      <div className="date-divider">
        <span>2025년 9월 20일</span>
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