import DashboardSections from '../components/DashboardSections';
import Header from '../components/Header';

export default function CustomerDashboard() {
  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)]">
      <div className="flex min-h-screen w-full flex-col">
        <Header pageTitle="Customer Home" />
        <main className="w-full flex-1">
          <div>
            <DashboardSections />
          </div>
        </main>
      </div>
    </div>
  );
}