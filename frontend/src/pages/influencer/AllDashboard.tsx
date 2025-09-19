import DashboardLayout from '../../components/layout/InfluencerLayout';
import UserProfileCard from '../../components/allDashboard/UserProfileCard';
import ChannelViewsChart from '../../components/allDashboard/ChannelViewsChart';
import ConnectedAccountsCard from '../../components/allDashboard/ConnectedAccountsCard';
import EngagementStatsCard from '../../components/allDashboard/EngagementStatsCard';
import PopularKeywordsCard from '../../components/allDashboard/PopularKeywordsCard';
import '../../styles/dashboard/Dashboard.css';

const Dashboard = () => {
  return (
    <DashboardLayout>
      <div className="dashboard-container">
        <div className="dashboard-grid">
          {/* 좌측 상단: 사용자 프로필 카드 */}
          <div className="grid-item profile-card">
            <UserProfileCard />
          </div>
          
          {/* 우측 상단: 채널별 조회수 비교 차트 */}
          <div className="grid-item chart-card">
            <ChannelViewsChart />
          </div>
          
          {/* 좌측 하단: 현재 연결된 계정 요약 */}
          <div className="grid-item accounts-card">
            <ConnectedAccountsCard />
          </div>
          
          {/* 중앙 하단: 호감도 수준 */}
          <div className="grid-item engagement-card">
            <EngagementStatsCard />
          </div>
          
          {/* 우측 하단: 인기 제목 키워드 TOP 3 */}
          <div className="grid-item keywords-card">
            <PopularKeywordsCard />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
