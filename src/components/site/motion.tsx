"use client";

import { MotionConfig, motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

/** Turns transform animations into plain fades for visitors who prefer reduced motion. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Gentle fade-up when the element scrolls into view. */
export function FadeIn({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

const tags = { div: motion.div, ul: motion.ul, ol: motion.ol, dl: motion.dl, li: motion.li } as const;
type Tag = keyof typeof tags;

/**
 * Children marked with <StaggerItem> animate in one after another.
 * `onLoad` plays on page load (hero); otherwise it plays when scrolled into view.
 */
export function Stagger({ as = "div", onLoad, className, children }: { as?: Tag; onLoad?: boolean; className?: string; children: ReactNode }) {
  const Component = tags[as];
  return (
    <Component
      className={className}
      variants={container}
      initial="hidden"
      {...(onLoad ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "-60px" } })}
    >
      {children}
    </Component>
  );
}

export function StaggerItem({ as = "div", className, children }: { as?: Tag; className?: string; children: ReactNode }) {
  const Component = tags[as];
  return (
    <Component className={className} variants={item}>
      {children}
    </Component>
  );
}
