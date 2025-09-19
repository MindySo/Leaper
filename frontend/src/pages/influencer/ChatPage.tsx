import DashboardLayout from '../../components/layout/InfluencerLayout';

const ChatPage = () => {
  return (
    <DashboardLayout>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%'
      }}>
        <h1 style={{ 
          color: '#333',
          fontSize: '2rem',
          textAlign: 'center'
        }}>
          채팅
        </h1>
      </div>
    </DashboardLayout>
  );
};

export default ChatPage;
