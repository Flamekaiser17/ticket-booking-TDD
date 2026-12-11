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
    <div className="min-h-screen bg-[#FAF9F6] text-[#111318] flex flex-col">
      <Navbar activeView={effectiveView} onNavigate={setActiveView} />
      <main className="flex-1">
        {effectiveView === 'events' && (
          <EventsDashboard onViewBookings={() => setActiveView('bookings')} />
        )}
        {effectiveView === 'bookings' && (
          <MyBookingsView onExploreEvents={() => setActiveView('events')} />
        )}
        {effectiveView === 'admin' && isAdmin && <AdminStudioView />}
      </main>
      <footer className="border-t border-[#E6E3DC] bg-white/60 py-5 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span className="font-mono uppercase tracking-[0.14em]">
            StagePass — Editorial Box Office
          </span>
          <span>Atomic Seat Locking • Instant Digital Passes</span>
        </div>
      </footer>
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
