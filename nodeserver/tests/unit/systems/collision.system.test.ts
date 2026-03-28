import { collisionSystem } from '../../../src/systems/collision.system.js';

describe('collisionSystem', () => {
  it('detects intersecting circles', () => {
    expect(
      collisionSystem.intersects(
        { x: 0, y: 0, r: 10 },
        { x: 5, y: 5, r: 5 },
      ),
    ).toBe(true);
  });

  it('returns false for separate circles', () => {
    expect(
      collisionSystem.intersects(
        { x: 0, y: 0, r: 10 },
        { x: 30, y: 30, r: 5 },
      ),
    ).toBe(false);
  });
});
