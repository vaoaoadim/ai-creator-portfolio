import { useSyncExternalStore } from 'react';
import { Dither } from '@/components/ui/dither';
import '../styles/dither-utilities.css';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const pointerQuery =
  '(min-width: 768px) and (hover: hover) and (pointer: fine)';
const colors = [
  'var(--gas-navy)',
  'var(--gas-light-gray)',
  'var(--gas-yellow)',
  'var(--gas-orange)',
  'var(--gas-blue)',
  'var(--gas-ash-copper)',
  'var(--gas-red)',
  'var(--gas-light-yellow)',
] as const;

const gasoline = `
float field(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * vec2(2.6 * sqrt(uAspect), 2.1);
  vec2 drift = vec2(0.058, -0.034) * t;
  vec2 flow = vec2(
    fbm(p * 0.83 + drift),
    fbm(p * 1.12 - drift.yx + vec2(5.2, 1.8))
  );
  vec2 warped = p + (flow - 0.5) * vec2(2.7, 2.0);
  float curl = fbm(warped * vec2(1.23, 0.76) + vec2(2.4, -1.7));
  float film = 0.5 + 0.5 * sin(warped.x * 1.26 - warped.y * 1.45 + curl * 8.0);
  return smoothstep(0.06, 0.94, 0.70 * film + 0.30 * curl);
}
`;

function subscribeToMedia(query: string, onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const subscribeToReducedMotion = (onChange: () => void) =>
  subscribeToMedia(reducedMotionQuery, onChange);
const subscribeToPointer = (onChange: () => void) =>
  subscribeToMedia(pointerQuery, onChange);

export default function HeroDither() {
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true,
  );
  const canHoverWithPointer = useSyncExternalStore(
    subscribeToPointer,
    () => window.matchMedia(pointerQuery).matches,
    () => false,
  );

  return (
    <Dither
      shader={gasoline}
      colors={colors}
      dotSize={2}
      intensity={0.3}
      matrix={8}
      speed={reducedMotion ? 0 : 1}
      fps={30}
      interactive={canHoverWithPointer && !reducedMotion}
      className="absolute inset-0 size-full"
    />
  );
}
