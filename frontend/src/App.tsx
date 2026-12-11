import { useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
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
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="bg-white border border-[#E6E3DC] rounded-2xl p-8">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FF4D2D] font-semibold">
                My Passes
              </p>
              <h1 className="mt-2 text-2xl font-bold">My Bookings</h1>
              <p className="mt-2 text-sm text-[#5C626E]">
                Booking history and one-click cancellation will be wired in the next step.
              </p>
            </div>
          </section>
        )}
        {effectiveView === 'admin' && isAdmin && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="bg-white border border-[#E6E3DC] rounded-2xl p-8">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FF4D2D] font-semibold">
                Box-Office Management
              </p>
              <h1 className="mt-2 text-2xl font-bold">Admin Studio</h1>
              <p className="mt-2 text-sm text-[#5C626E]">
                Event creation, updates, deletion, and seat replenishment will be wired in the next step.
              </p>
            </div>
          </section>
        )}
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
