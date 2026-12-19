import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PairedQuotationWorkspace } from '../src/features/competitive-market/PairedQuotationWorkspace';
import { RuntimeProvider } from '../src/app/runtime';
import { ApiClient } from '../src/lib/api/client';
import { AuthSession } from '../src/lib/auth/session';
import { createQueryClient } from '../src/lib/api/query';
import { laboratoryWorkspaceV2, teamId } from './paired-quotation-fixtures';
import { json, sessionId, sessionTransport, tokens, vault } from './helpers';

afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear(); });

function mountWorkspace(readiness?: { ready: boolean | null; required: boolean; canSetReady: boolean; blockers: string[] }) {
  const workspace = laboratoryWorkspaceV2();
  const transport: typeof fetch = async input => {
    const path = String(input);
    if (path.endsWith('/auth/refresh')) return json(tokens());
    if (path.endsWith('/workspace')) return json(workspace);
    if (path.endsWith('/lobby')) return json({ sessionId, scenarioTitle: 'Introductory laboratory', teams: [{ teamId, name: 'Seminar A' }] });
    return json([]);
  };
  const api = new ApiClient('', undefined, sessionTransport(transport));
  const auth = new AuthSession(api, vault(tokens()));
  return auth.initialize().then(() => render(
    <RuntimeProvider runtime={{ api, auth, queries: createQueryClient() }}>
      <MemoryRouter><PairedQuotationWorkspace sessionId={sessionId} teamId={teamId} gameplay={{ identifier: 'Honeyville.PairedQuotation', version: 2 }} readiness={readiness} /></MemoryRouter>
    </RuntimeProvider>,
  ));
}

it('keeps round readiness unavailable until the authoritative workflow grants permission', async () => {
  await mountWorkspace();
  expect(await screen.findByTestId('academic-workspace')).toBeVisible();
  expect(screen.getByTestId('academic-workspace').querySelector('.ms-next-step')?.textContent).toMatch(/review the authorized quotation action/i);
  expect(screen.getByRole('button', { name: 'Mark period ready' })).toBeDisabled();
  expect(screen.getByText(/Recovering the authoritative readiness permission/)).toBeVisible();
});

it('shows current round readiness from the server instead of an optimistic local state', async () => {
  await mountWorkspace({ ready: true, required: true, canSetReady: false, blockers: [] });
  expect(await screen.findByText(/The server reports you are ready for this period/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Mark period ready' })).toBeNull();
});
