import DashboardLayout from '../../components/layout/InfluencerLayout';
import InfluencerChat from '../../components/chat/InfluencerChat';

const ChatPage: React.FC = () => {
  return (
    <DashboardLayout>
      <div style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        padding: '20px',
        overflow: 'hidden'
      }}>
        <InfluencerChat />
      </div>
    </DashboardLayout>
  );
};

export default ChatPage;
