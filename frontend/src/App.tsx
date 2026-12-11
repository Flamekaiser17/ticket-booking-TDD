import { AuthScreen } from './components/auth/AuthScreen';
import { AuthProvider, useAuth } from './context/AuthContext';

function StagePassRouter() {
  const { isAuthenticated, user, logout } = useAuth();

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#111318] p-8">
      <div className="max-w-3xl mx-auto bg-white border border-[#E6E3DC] rounded-2xl p-6 flex items-center justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#FF4D2D]">
            Signed In ({user?.role})
          </p>
          <h1 className="text-xl font-bold mt-1">{user?.name}</h1>
        </div>
        <button
          type="button"
          onClick={logout}
          className="px-4 py-2 rounded-xl border border-[#E6E3DC] text-sm font-semibold hover:bg-[#FAF9F6] cursor-pointer"
        >
          Logout
        </button>
      </div>
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <StagePassRouter />
    </AuthProvider>
  );
}

export default App;
