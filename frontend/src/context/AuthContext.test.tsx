import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/client';
import { AuthProvider, useAuth } from './AuthContext';

function AuthConsumer() {
  const { user, token, isAuthenticated, isAdmin, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? 'yes' : 'no'}</span>
      <span data-testid="admin-state">{isAdmin ? 'admin' : 'user'}</span>
      <span data-testid="user-name">{user?.name ?? 'guest'}</span>
      <span data-testid="token-val">{token ?? 'none'}</span>
      <button
        type="button"
        onClick={() => login({ email: 'a@example.com', password: 'password123' })}
      >
        Trigger Login
      </button>
      <button type="button" onClick={logout}>
        Trigger Logout
      </button>
    </div>
  );
}

describe('AuthContext & apiClient', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('persists JWT token and user profile in localStorage and attaches Bearer header', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token: 'jwt-abc-123',
            user: {
              id: 'u-1',
              name: 'Maya Rao',
              email: 'a@example.com',
              role: 'ADMIN',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId('auth-state')).toHaveTextContent('no');

    await user.click(screen.getByRole('button', { name: 'Trigger Login' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('yes');
    });

    expect(screen.getByTestId('admin-state')).toHaveTextContent('admin');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Maya Rao');
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-abc-123');
    expect(window.localStorage.getItem(USER_STORAGE_KEY)).toContain('Maya Rao');

    await apiClient.events.listUpcoming();
    const secondCallHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    expect(secondCallHeaders.get('Authorization')).toBe('Bearer jwt-abc-123');

    await user.click(screen.getByRole('button', { name: 'Trigger Logout' }));
    expect(screen.getByTestId('auth-state')).toHaveTextContent('no');
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('surfaces backend error details clearly on failed requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'Valid email is required',
          details: ['Valid email is required', 'Password must be at least 6 characters'],
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      apiClient.auth.register({ name: 'Test', email: 'bad', password: '12' }),
    ).rejects.toThrow('Valid email is required • Password must be at least 6 characters');
  });
});
