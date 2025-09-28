import DashboardLayout from '../../components/layout/InfluencerLayout';
import InfluencerChat from '../../components/chat/InfluencerChat';

const ChatPage: React.FC = () => {
  return (
    <DashboardLayout>
      <div style={{
        display: 'flex',
        width: 'calc(100vw - 250px)', // 사이드바 너비 제외
        height: 'calc(100vh - 80px)', // 헤더만 제외
        margin: '-20px', // 레이아웃 패딩 제거
        overflow: 'hidden'
      }}>
        <InfluencerChat />
      </div>
    </DashboardLayout>
  );
};

export default ChatPage;
