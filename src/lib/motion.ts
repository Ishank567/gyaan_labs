"use client";
export const prefersReducedMotion = () => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};
export const EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1];
