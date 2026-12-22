import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RuntimeProvider } from '../src/app/runtime';
import { AppRoutes } from '../src/app/router';
import { ApiClient } from '../src/lib/api/client';
import { AuthSession } from '../src/lib/auth/session';
import { createQueryClient } from '../src/lib/api/query';
import { json, sessionId, sessionTransport, tokens, vault } from './helpers';

vi.mock('../src/lib/signalr/session-connection', async importOriginal => {
  const original = await importOriginal<typeof import('../src/lib/signalr/session-connection')>();
  return { ...original, createConnection: () => ({
    start: async () => {}, stop: async () => {}, invoke: async () => {}, on: () => {}, off: () => {},
    onreconnecting: () => {}, onreconnected: () => {}, onclose: () => {},
  }) };
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear(); });

it('does not claim a student was removed when session recovery returns an ambiguous 404', async () => {
  const transport: typeof fetch = async input => {
    if (String(input).endsWith('/auth/refresh')) return json(tokens());
    if (String(input).includes('/state')) return json({ title: 'session.not_found', status: 404, detail: 'Not found.' }, 404);
    throw new Error(`Unexpected request: ${String(input)}`);
  };
  const api = new ApiClient('', undefined, sessionTransport(transport));
  const auth = new AuthSession(api, vault(tokens()));
  const queries = createQueryClient();
  render(<RuntimeProvider runtime={{ api, auth, queries }}><MemoryRouter initialEntries={[`/simulation/${sessionId}`]}><AppRoutes /></MemoryRouter></RuntimeProvider>);
  expect(await screen.findByRole('heading', { name: 'We can’t open this session' })).toBeVisible();
  expect(screen.getByText(/may have closed, your access may have changed, or this link may no longer be valid/i)).toBeVisible();
  expect(screen.queryByText(/you were removed/i)).toBeNull();
  queries.clear();
});
