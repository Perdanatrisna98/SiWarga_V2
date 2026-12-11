"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useReducedMotion,
  type HTMLMotionProps,
  type Variants,
} from "framer-motion";
import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

export const SPRING_EXPRESSIVE = {
  type: "spring",
  stiffness: 340,
  damping: 26,
  mass: 0.85,
} as const;

export const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 420,
  damping: 28,
} as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: EASE },
  },
};

export function staggerContainer(
  stagger = 0.05,
  delayChildren = 0,
): Variants {
  return {
    hidden: {},
    visible: {
      transition: { staggerChildren: stagger, delayChildren },
    },
  };
}

type FadeInProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
};

/** Fade + slide konten masuk saat pertama kali dirender. */
export function FadeIn({
  children,
  className,
  delay = 0,
  y = 10,
  duration = 0.32,
}: FadeInProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

type StaggerProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
  once?: boolean;
};

/** Container yang mengatur animasi berurutan untuk anak StaggerItem. */
export function Stagger({
  children,
  className,
  stagger = 0.05,
  delay = 0,
  once = true,
}: StaggerProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView={reduce ? undefined : "visible"}
      viewport={{ once, amount: 0.1 }}
      variants={staggerContainer(stagger, delay)}
    >
      {children}
    </motion.div>
  );
}

type StaggerItemProps = {
  children: ReactNode;
  className?: string;
  y?: number;
  lift?: boolean;
};

/** Anak dari Stagger: fade-up spring halus dan opsional terangkat saat hover. */
export function StaggerItem({
  children,
  className,
  y = 10,
  lift = false,
}: StaggerItemProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      variants={
        reduce
          ? undefined
          : {
              hidden: { opacity: 0, y },
              visible: {
                opacity: 1,
                y: 0,
                transition: SPRING_EXPRESSIVE,
              },
            }
      }
      whileHover={reduce || !lift ? undefined : { y: -3 }}
      transition={SPRING_EXPRESSIVE}
    >
      {children}
    </motion.div>
  );
}

/** Kartu interaktif dengan efek angkat halus dan highlight border Cobalt Blue. */
export function HoverCard({
  children,
  className,
  ...props
}: HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={cn(
        "rounded-xl border border-zinc-200 bg-white transition-colors hover:border-blue-200",
        className,
      )}
      whileHover={reduce ? undefined : { y: -3 }}
      transition={SPRING_EXPRESSIVE}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/** Tombol dengan feedback tekan/hover memakai spring Framer Motion. */
export function PressableButton({
  className,
  children,
  ...props
}: HTMLMotionProps<"button">) {
  const reduce = useReducedMotion();

  return (
    <motion.button
      className={className}
      whileHover={reduce ? undefined : { y: -1 }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={SPRING_SNAPPY}
      {...props}
    >
      {children}
    </motion.button>
  );
}

type NumberTickerProps = {
  value: number;
  format?: "number" | "currency" | "percent";
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
};

/** Animasi angka berhitung naik dari 0 ke nilai target dengan tabular-nums. */
export function NumberTicker({
  value,
  format = "number",
  prefix = "",
  suffix = "",
  className,
  duration = 0.85,
}: NumberTickerProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (reduce || !inView) return;

    const controls = animate(0, value, {
      duration,
      ease: EASE,
      onUpdate: (latest) => {
        setDisplay(Math.round(latest));
      },
      onComplete: () => {
        setDisplay(value);
      },
    });

    return () => controls.stop();
  }, [value, inView, reduce, duration]);

  const currentValue = reduce ? value : display;

  const formatted = (() => {
    if (format === "currency") {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(currentValue);
    }
    if (format === "percent") {
      return `${currentValue}%`;
    }
    return new Intl.NumberFormat("id-ID").format(currentValue);
  })();

  return (
    <span ref={ref} className={cn("font-mono tabular-nums", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

type AnimatedTabPillProps = {
  layoutId?: string;
  className?: string;
};

/** Indikator pill aktif yang meluncur halus antar tab/filter menggunakan layoutId. */
export function AnimatedTabPill({
  layoutId = "active-tab-pill",
  className,
}: AnimatedTabPillProps) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-lg bg-white shadow-xs ring-1 ring-zinc-200/80",
          className,
        )}
      />
    );
  }

  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      transition={SPRING_SNAPPY}
      className={cn(
        "absolute inset-0 rounded-lg bg-white shadow-xs ring-1 ring-zinc-200/80",
        className,
      )}
    />
  );
}

/** Indikator aktif pada menu Sidebar yang meluncur halus antar route. */
export function SidebarActivePill({
  className,
}: {
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-lg bg-blue-50 ring-1 ring-blue-200/70",
          className,
        )}
      />
    );
  }

  return (
    <motion.span
      aria-hidden="true"
      layoutId="sidebar-active-pill"
      transition={SPRING_SNAPPY}
      className={cn(
        "absolute inset-0 rounded-lg bg-blue-50 ring-1 ring-blue-200/70",
        className,
      )}
    />
  );
}

/** Kontainer buka/tutup halus untuk filter lanjutan, alert, atau panel kondisional. */
export function AnimatedCollapse({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={reduce ? undefined : { opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className={cn("overflow-hidden", className)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Titik indikator dengan denyut halus. */
export function PulseDot({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <motion.span
      className={className}
      animate={
        reduce
          ? undefined
          : { scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }
      }
      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

/** Spinner loading dengan rotasi Framer Motion. */
export function Spinner({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <motion.span
      className={className}
      animate={reduce ? undefined : { rotate: 360 }}
      transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
    />
  );
}

/** Animasi transisi halaman yang dipakai lewat file template.tsx. */
export function PageTransition({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (reduce || !page) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        page,
        { x: -18 },
        {
          x: 0,
          duration: 0.42,
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }, page);

    return () => context.revert();
  }, [reduce]);

  return (
    <motion.div
      className="min-w-0"
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: EASE }}
    >
      <div ref={pageRef} className={className}>
        {children}
      </div>
    </motion.div>
  );
}
