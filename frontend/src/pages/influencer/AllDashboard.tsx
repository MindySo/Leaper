import DashboardLayout from '../../components/layout/InfluencerLayout';
import { DashboardContainer } from '../../components/dashboard';
import '../../styles/dashboard/Dashboard.css';

const Dashboard = () => {
  return (
    <DashboardLayout>
      <DashboardContainer />
    </DashboardLayout>
  );
};

export default Dashboard;
