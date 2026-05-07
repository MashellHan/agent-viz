import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SidebarTabs } from '../src/components/SidebarTabs';

// Iter-3 update: SidebarTabs is now the merged 2-tab Live/Ended pill row
// (iter-1 in-scope redesign). The Live tab folds active+idle and renders
// a "<active> + <idle>" breakdown when `liveBreakdown` is supplied.
// `SidebarTabId` is declared locally inside the component (kept out of
// `deriveSidebarTab.ts` per reviewer iter-2 B1).
type SidebarTabId = 'live' | 'ended';

describe('SidebarTabs', () => {
  it('renders two tabs labelled Live/Ended with counts', () => {
    render(
      <SidebarTabs
        tab="live"
        counts={{ live: 8, ended: 27 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('tab', { name: /Live/i })).toHaveTextContent('8');
    expect(screen.getByRole('tab', { name: /Ended/i })).toHaveTextContent('27');
  });

  it('renders the active+idle breakdown inside the Live pill when liveBreakdown is provided', () => {
    render(
      <SidebarTabs
        tab="live"
        counts={{ live: 8, ended: 0 }}
        liveBreakdown={{ active: 5, idle: 3 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('tab', { name: /Live/i })).toHaveTextContent('5 + 3');
  });

  it('marks the current tab with aria-selected=true', () => {
    render(
      <SidebarTabs
        tab="ended"
        counts={{ live: 0, ended: 1 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('tab', { name: /Ended/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: /Live/i })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('clicking a tab fires onChange with that tab id', async () => {
    const onChange = vi.fn<(t: SidebarTabId) => void>();
    render(
      <SidebarTabs
        tab="live"
        counts={{ live: 0, ended: 0 }}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('tab', { name: /Ended/i }));
    expect(onChange).toHaveBeenCalledWith('ended');
  });

  it('renders zero counts without crashing', () => {
    render(
      <SidebarTabs
        tab="live"
        counts={{ live: 0, ended: 0 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});
