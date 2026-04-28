import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SidebarTabs } from '../src/components/SidebarTabs';
import type { SidebarTab } from '../src/replay/selectors/deriveSidebarTab';

describe('SidebarTabs', () => {
  it('renders three tabs labelled Active/Idle/Ended with counts', () => {
    render(
      <SidebarTabs
        tab="active"
        counts={{ active: 5, idle: 3, ended: 27 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('tab', { name: /Active/i })).toHaveTextContent('5');
    expect(screen.getByRole('tab', { name: /Idle/i })).toHaveTextContent('3');
    expect(screen.getByRole('tab', { name: /Ended/i })).toHaveTextContent('27');
  });

  it('marks the current tab with aria-selected=true', () => {
    render(
      <SidebarTabs
        tab="idle"
        counts={{ active: 0, idle: 1, ended: 0 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('tab', { name: /Idle/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: /Active/i })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('clicking a tab fires onChange with that tab id', async () => {
    const onChange = vi.fn<(t: SidebarTab) => void>();
    render(
      <SidebarTabs
        tab="active"
        counts={{ active: 0, idle: 0, ended: 0 }}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('tab', { name: /Ended/i }));
    expect(onChange).toHaveBeenCalledWith('ended');
  });

  it('renders zero counts without crashing', () => {
    render(
      <SidebarTabs
        tab="active"
        counts={{ active: 0, idle: 0, ended: 0 }}
        onChange={() => {}}
      />,
    );
    expect(screen.getAllByRole('tab')).toHaveLength(3);
  });
});
