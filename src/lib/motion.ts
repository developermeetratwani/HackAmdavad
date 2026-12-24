export const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

export const SECTION_VIEWPORT = {
  once: true,
  amount: 0.12,
} as const;

export function sectionTransition(delay = 0) {
  return {
    duration: 0.65,
    delay,
    ease: LUXURY_EASE,
  };
}

export function cardTransition(index = 0) {
  return {
    duration: 0.55,
    delay: Math.min(index * 0.07, 0.35),
    ease: LUXURY_EASE,
  };
}
