export const collisionSystem = {
  intersects(a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const distanceSquared = dx * dx + dy * dy;
    const radiusSum = a.r + b.r;
    return distanceSquared <= radiusSum * radiusSum;
  },
};
