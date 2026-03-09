import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          onClick={() => navigate('/forms')}
          className="app-logo-btn"
        >
          Forms
        </button>
        <div className="app-header-actions">
          <button type="button" onClick={() => logout()} className="app-btn app-btn--secondary">
            Log out
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
