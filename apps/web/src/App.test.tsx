import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('SharePlate application shell', () => {
  it('renders the landing page and primary navigation', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /good food deserves to be shared/i })).toBeVisible();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeVisible();
    expect(screen.getByRole('link', { name: /how shareplate works/i })).toHaveAttribute(
      'href',
      '/about',
    );
  });

  it('renders the about route', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /share surplus/i })).toBeVisible();
  });
});
