import { useState } from 'react';
import { AdminStudioView } from './components/admin/AdminStudioView';
import { AuthScreen } from './components/auth/AuthScreen';
import { MyBookingsView } from './components/bookings/MyBookingsView';
import { EventsDashboard } from './components/events/EventsDashboard';
import { Navbar, type AppView } from './components/layout/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';

function AuthenticatedShell() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('events');

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const effectiveView: AppView = activeView === 'admin' && !isAdmin ? 'events' : activeView;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111318]">
      <Navbar activeView={effectiveView} onNavigate={setActiveView} />
      <main>
        {effectiveView === 'events' && (
          <EventsDashboard onViewBookings={() => setActiveView('bookings')} />
        )}
        {effectiveView === 'bookings' && (
          <MyBookingsView onExploreEvents={() => setActiveView('events')} />
        )}
        {effectiveView === 'admin' && isAdmin && <AdminStudioView />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AuthenticatedShell />
    </AuthProvider>
  );
}

export default App;
