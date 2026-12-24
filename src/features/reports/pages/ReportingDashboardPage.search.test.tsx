// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ReportingDashboardPage from './ReportingDashboardPage';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: {} }) }));
vi.mock('../hooks/useReportCatalog', () => ({
  useReportTemplatesBrowse: () => ({ data: undefined, isLoading: false, isError: false }),
}));

function open(url = '/reports/dashboard') {
  const router = createMemoryRouter(
    [
      { path: '/reports/dashboard', element: <ReportingDashboardPage /> },
      { path: '/reports/formats/:code', element: <p>format page</p> },
    ],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  return router;
}
const box = () => screen.getByLabelText<HTMLInputElement>('Search');
const total = () => Number(/(\d+) of \d+ formats/.exec(document.body.textContent ?? '')?.[1]);
const names = () => screen.queryAllByRole('button').filter((b) => b.title.includes(' — ')).map((b) => b.textContent ?? '');

afterEach(cleanup);

describe('reports dashboard search', () => {
  it('keeps the spaces while typing and filters by every word', async () => {
    const router = open();
    const all = total();
    await userEvent.type(box(), 'daily status ');
    expect(box().value).toBe('daily status ');
    expect(router.state.location.search).toBe('?q=daily+status');
    expect(names()).toHaveLength(3);
    expect(total()).toBe(3);
    await userEvent.click(screen.getByLabelText('Clear search'));
    expect(box().value).toBe('');
    expect(document.activeElement).toBe(box());
    expect(total()).toBe(all);
    expect(router.state.location.search).toBe('');
  }, 60_000);

  it('edits in the middle of the text and clears with Escape', async () => {
    open('/reports/dashboard?q=arrival+notice');
    expect(box().value).toBe('arrival notice');
    await userEvent.type(box(), 'sea ', { initialSelectionStart: 8, initialSelectionEnd: 8 });
    expect(box().value).toBe('arrival sea notice');
    await userEvent.keyboard('{Escape}');
    expect(box().value).toBe('');
  }, 60_000);

  it('restores the search after opening a format and going back, and drops it on a fresh link', async () => {
    const router = open();
    await userEvent.type(box(), 'dsr');
    await userEvent.click(screen.getByText(/DSR/));
    expect(screen.getByText('format page')).toBeTruthy();
    await act(() => router.navigate(-1));
    expect(box().value).toBe('dsr');
    expect(names()).toHaveLength(1);
    await act(() => router.navigate('/reports/dashboard'));
    expect(box().value).toBe('');
  }, 60_000);

  it('says so when nothing matches, also when only one column is shown', async () => {
    open();
    await userEvent.type(box(), 'zzz');
    expect(screen.getByText('No formats match this search.')).toBeTruthy();
    cleanup();
    open('/reports/dashboard?context=invoice&q=hbl');
    expect(total()).toBe(names().length);
  }, 60_000);
});
