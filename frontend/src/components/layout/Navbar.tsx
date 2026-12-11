import { CalendarRange, LogOut, Shield, Ticket, TicketCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type AppView = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

/**
 * Authenticated top navigation bar with brand mark, role-aware tabs, and session controls.
 */
export function Navbar({ activeView, onNavigate }: NavbarProps) {
  const { user, isAdmin, logout } = useAuth();

  const navItems: Array<{ id: AppView; label: string; icon: typeof CalendarRange }> = [
    { id: 'events', label: 'Explore Events', icon: CalendarRange },
    { id: 'bookings', label: 'My Bookings', icon: TicketCheck },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin Studio', icon: Shield }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E6E3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#111318] text-[#FAF9F6] flex items-center justify-center shrink-0">
              <Ticket className="w-4 h-4 text-[#FF4D2D]" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-[#111318] block leading-none">
                StagePass
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B7280]">
                Box Office
              </span>
            </div>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#111318] text-[#FAF9F6]'
                      : 'text-[#4B5563] hover:text-[#111318] hover:bg-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Identity & Logout */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 bg-white border border-[#E6E3DC] rounded-xl px-3 py-1.5">
              <span className="text-xs font-semibold text-[#111318] max-w-36 truncate">
                {user?.name}
              </span>
              <span
                className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                  isAdmin
                    ? 'bg-[#FF4D2D]/12 text-[#E63E20] border border-[#FF4D2D]/25'
                    : 'bg-[#F3F1EB] text-[#4B5563] border border-[#E6E3DC]'
                }`}
              >
                {user?.role}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E3DC] bg-white hover:border-[#111318] text-xs font-semibold text-[#111318] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <nav
          aria-label="Mobile navigation"
          className="flex md:hidden items-center justify-between gap-2 pb-3 overflow-x-auto"
        >
          <div className="flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#111318] text-[#FAF9F6]'
                      : 'bg-white border border-[#E6E3DC] text-[#4B5563]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <span
            className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md shrink-0 ${
              isAdmin
                ? 'bg-[#FF4D2D]/12 text-[#E63E20] border border-[#FF4D2D]/25'
                : 'bg-white text-[#4B5563] border border-[#E6E3DC]'
            }`}
          >
            {user?.role}
          </span>
        </nav>
      </div>
    </header>
  );
}
