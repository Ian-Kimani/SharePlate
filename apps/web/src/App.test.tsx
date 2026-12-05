import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';
import { AuthProvider } from './context/AuthContext';

function renderApp(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('SharePlate application', () => {
  it('renders the landing page and discovery navigation', () => {
    renderApp('/');

    expect(screen.getByRole('heading', { name: /good food deserves to be shared/i })).toBeVisible();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeVisible();
    expect(screen.getByRole('link', { name: /explore available food/i })).toHaveAttribute(
      'href',
      '/browse',
    );
  });

  it('renders the about route', () => {
    renderApp('/about');

    expect(screen.getByRole('heading', { name: /share surplus/i })).toBeVisible();
  });

  it('offers account creation and sign-in when logged out', () => {
    renderApp('/');

    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    const joinLink = screen.getAllByRole('link').find((link) => link.textContent?.trim() === 'Join');
    expect(joinLink).toHaveAttribute('href', '/register');
  });
});
