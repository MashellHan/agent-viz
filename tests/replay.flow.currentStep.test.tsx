import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { CurrentStepPanel } from '../src/replay/flow/CurrentStepPanel';
import type { Span } from '../src/types/agent';

const frames: Span[] = [
  {
    id: 'a',
    sessionId: 's',
    timestamp: 0,
    isSidechain: false,
    action: { kind: 'user_message', text: 'hi', isMeta: false },
    raw: {},
  },
  {
    id: 'b',
    sessionId: 's',
    timestamp: 1000,
    isSidechain: false,
    action: { kind: 'file_edit', filePath: 'src/x.ts', replaceAll: false, oldString: 'a', newString: 'b' },
    raw: {},
  },
];

describe('CurrentStepPanel', () => {
  it('renders header with kind label and step counter', () => {
    const { getByTestId, getByText } = render(<CurrentStepPanel frames={frames} currentFrame={1} />);
    const panel = getByTestId('current-step-panel');
    expect(panel.getAttribute('data-kind')).toBe('file_edit');
    expect(getByText(/step 2 \/ 2/)).toBeDefined();
  });

  it('uses the shared NodeBody (file_edit body container present)', () => {
    const { getByTestId } = render(<CurrentStepPanel frames={frames} currentFrame={1} />);
    expect(getByTestId('file-edit-body')).toBeDefined();
  });

  it('shows empty state when frame index is out of range', () => {
    const { getByText } = render(<CurrentStepPanel frames={frames} currentFrame={99} />);
    expect(getByText(/No frame selected/)).toBeDefined();
  });
});
