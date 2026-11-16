"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  /** Seconds the count-up takes. */
  duration?: number;
}

/** Counts up to `value`, or shows it at once when the user prefers reduced motion. */
export function AnimatedNumber({ value, prefix = "", suffix = "", duration = 1.4 }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const text = useTransform(count, (current) => `${prefix}${Math.round(current)}${suffix}`);

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return controls.stop;
  }, [count, duration, reduceMotion, value]);

  return <motion.span>{text}</motion.span>;
}
