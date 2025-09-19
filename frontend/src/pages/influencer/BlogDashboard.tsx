import DashboardLayout from '../../components/layout/InfluencerLayout';

const BlogDashboard = () => {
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
          블로그 대시보드
        </h1>
      </div>
    </DashboardLayout>
  );
};

export default BlogDashboard;
