"use client";

import { useEffect, useRef, useState } from "react";
import { MotionConfig, animate, motion, useInView } from "framer-motion";

const EASE = [0.2, 0.7, 0.2, 1];

export function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Fade + rise when scrolled into view. */
export function Reveal({ children, className, delay = 0, y = 24, as = "div", ...rest }) {
  const M = motion[as] || motion.div;
  return (
    <M
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </M>
  );
}

/** Card hover lift (translateY + soft shadow), as .gd-lift in the reference. */
export function Lift({ children, className, as = "div", ...rest }) {
  const M = motion[as] || motion.div;
  return (
    <M whileHover={{ y: -6, boxShadow: "0 14px 30px rgba(31,58,25,.14)" }} transition={{ duration: 0.3 }} className={className} {...rest}>
      {children}
    </M>
  );
}

/** Slow zoom-out on the hero image (Ken Burns). */
export function KenBurns({ children, className }) {
  return (
    <motion.div initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 12, ease: "easeOut" }} className={className}>
      {children}
    </motion.div>
  );
}

export function HeroTitle({ children, className }) {
  return (
    <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.15, ease: EASE }} className={className}>
      {children}
    </motion.h1>
  );
}

/** Count-up number that starts when it scrolls into view. */
export function StatCounter({ value, sinceYear, suffix = "", className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-35% 0px" });
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (!inView) return;
    const target = sinceYear ? Math.max(value, new Date().getFullYear() - sinceYear) : value;
    const controls = animate(0, target, { duration: 1.8, ease: [0.33, 1, 0.68, 1], onUpdate: (v) => setText(String(Math.round(v))) });
    return () => controls.stop();
  }, [inView, value, sinceYear]);
  return (
    <div ref={ref} className={className}>
      <bdi dir="ltr">
        {text}
        {suffix}
      </bdi>
    </div>
  );
}

export function PanelSlide({ children, className, style }) {
  return (
    <motion.div initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className={className} style={style}>
      {children}
    </motion.div>
  );
}

export const M = motion;
