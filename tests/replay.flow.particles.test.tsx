import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { EdgeWithParticles, bezierPath, particleDurSeconds } from '../src/replay/flow/EdgeWithParticles';

describe('EdgeWithParticles', () => {
  it('particleDurSeconds = 0.8 / speed (clamped to >0)', () => {
    expect(particleDurSeconds(1)).toBeCloseTo(0.8);
    expect(particleDurSeconds(2)).toBeCloseTo(0.4);
    expect(particleDurSeconds(0.25)).toBeCloseTo(3.2);
    expect(particleDurSeconds(0)).toBeCloseTo(0.8); // clamped
  });

  it('bezierPath emits an M…C string between endpoints', () => {
    const d = bezierPath({ x: 0, y: 0 }, { x: 100, y: 50 }, 0.25);
    expect(d.startsWith('M 0 0 C')).toBe(true);
    expect(d.endsWith('100 50')).toBe(true);
  });

  it('renders three particles with begin offsets 0, -0.15, -0.3 when active', () => {
    const { container } = render(
      <svg>
        <EdgeWithParticles
          from={{ x: 0, y: 0 }}
          to={{ x: 100, y: 100 }}
          stroke="var(--edge-call)"
          speed={1}
          showParticles
        />
      </svg>,
    );
    const animations = container.querySelectorAll('animateMotion');
    expect(animations).toHaveLength(3);
    expect(animations[0].getAttribute('begin')).toBe('0s');
    expect(animations[1].getAttribute('begin')).toBe('-0.15s');
    expect(animations[2].getAttribute('begin')).toBe('-0.3s');
    for (const a of animations) {
      expect(a.getAttribute('dur')).toBe('0.8s');
    }
  });

  it('omits particles when showParticles=false (single static path)', () => {
    const { container } = render(
      <svg>
        <EdgeWithParticles
          from={{ x: 0, y: 0 }}
          to={{ x: 100, y: 100 }}
          stroke="var(--edge-default)"
          speed={1}
          showParticles={false}
        />
      </svg>,
    );
    expect(container.querySelectorAll('animateMotion')).toHaveLength(0);
    expect(container.querySelectorAll('path')).toHaveLength(1);
  });

  it('dur reflects 2× playback speed', () => {
    const { container } = render(
      <svg>
        <EdgeWithParticles
          from={{ x: 0, y: 0 }}
          to={{ x: 100, y: 100 }}
          stroke="var(--edge-call)"
          speed={2}
          showParticles
        />
      </svg>,
    );
    const a = container.querySelector('animateMotion');
    expect(a?.getAttribute('dur')).toBe('0.4s');
  });
});
