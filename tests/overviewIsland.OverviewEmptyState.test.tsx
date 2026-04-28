import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OverviewEmptyState } from '../src/replay/OverviewEmptyState';

describe('OverviewEmptyState', () => {
  it('renders the "no session" copy', () => {
    render(<OverviewEmptyState />);
    expect(screen.getByText(/pick a session/i)).toBeInTheDocument();
  });

  it('carries a stable test id for QA / e2e selectors', () => {
    render(<OverviewEmptyState />);
    expect(screen.getByTestId('overview-empty-state')).toBeInTheDocument();
  });
});
