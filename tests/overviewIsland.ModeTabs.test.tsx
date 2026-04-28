import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ModeTabs } from '../src/replay/ModeTabs';
import { useReplayStore } from '../src/replay/store';

describe('ModeTabs — Overview tab (⌘3) + post swimlane-retire', () => {
  beforeEach(() => {
    // Reset breadcrumb so the plain mode-tabs render path runs.
    useReplayStore.setState({ breadcrumb: [] });
  });

  it('renders only Flow + Overview tabs (swimlane retired)', () => {
    render(<ModeTabs mode="replay" onChange={() => {}} />);
    expect(screen.getByTestId('mode-tab-replay')).toBeInTheDocument();
    expect(screen.getByTestId('mode-tab-overview')).toBeInTheDocument();
    expect(screen.queryByTestId('mode-tab-swimlane')).toBeNull();
  });

  it('marks the active tab and lets the user switch to overview by click', () => {
    const onChange = vi.fn();
    render(<ModeTabs mode="replay" onChange={onChange} />);
    fireEvent.click(screen.getByTestId('mode-tab-overview'));
    expect(onChange).toHaveBeenCalledWith('overview');
  });

  it('overview tab carries the ⌘3 hint via title attribute', () => {
    render(<ModeTabs mode="overview" onChange={() => {}} />);
    const tab = screen.getByTestId('mode-tab-overview');
    expect(tab.getAttribute('title')).toMatch(/⌘3/);
    expect(tab.className).toMatch(/active/);
  });
});
