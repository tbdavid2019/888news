import NumberFlow, { continuous, type Format } from "@number-flow/react";
import { useEffect, useRef, useState } from "react";

export const FLOW_TIMINGS = {
  transformTiming: { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  spinTiming: { duration: 750, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  opacityTiming: { duration: 350, easing: "ease-out" },
} as const;

export const FLOW_PLUGINS = [continuous];

export interface AnimatedNumberProps {
  value: number;
  locales?: Intl.LocalesArgument;
  format?: Format;
  prefix?: string;
  suffix?: string;
  className?: string;
  /** Roll up from `from` (default 0) once on client mount while keeping SSR HTML exact. */
  entrance?: boolean;
  from?: number;
}

/**
 * Shared NumberFlow wrapper with tactile mechanical spin (`continuous` + 700–750ms easing).
 * When `entrance` is enabled, SSR and initial hydration render the exact `value` for SEO and
 * zero hydration mismatch, then the client snaps to `from` and rolls up to `value`.
 */
export function AnimatedNumber({
  value,
  locales = "en-US",
  format,
  prefix,
  suffix,
  className,
  entrance = false,
  from = 0,
}: AnimatedNumberProps) {
  if (!entrance) {
    return (
      <NumberFlow
        locales={locales}
        value={value}
        format={format}
        prefix={prefix}
        suffix={suffix}
        animated
        plugins={FLOW_PLUGINS}
        transformTiming={FLOW_TIMINGS.transformTiming}
        spinTiming={FLOW_TIMINGS.spinTiming}
        opacityTiming={FLOW_TIMINGS.opacityTiming}
        className={className}
      />
    );
  }
  return (
    <AnimatedEntranceNumber
      value={value}
      locales={locales}
      format={format}
      prefix={prefix}
      suffix={suffix}
      className={className}
      from={from}
    />
  );
}

function AnimatedEntranceNumber({
  value,
  locales = "en-US",
  format,
  prefix,
  suffix,
  className,
  from = 0,
}: Omit<AnimatedNumberProps, "entrance">) {
  const [display, setDisplay] = useState(value);
  const [animated, setAnimated] = useState(false);
  const didEntrance = useRef(false);

  useEffect(() => {
    if (didEntrance.current) {
      setDisplay(value);
      setAnimated(true);
      return;
    }
    didEntrance.current = true;
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || value === from) {
      setDisplay(value);
      setAnimated(true);
      return;
    }

    // Snap silently to `from`, wait two frames for the custom element to commit, then roll to `value`.
    setAnimated(false);
    setDisplay(from);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setAnimated(true);
        setDisplay(value);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [from, value]);

  return (
    <NumberFlow
      locales={locales}
      value={display}
      format={format}
      prefix={prefix}
      suffix={suffix}
      animated={animated}
      plugins={FLOW_PLUGINS}
      transformTiming={FLOW_TIMINGS.transformTiming}
      spinTiming={FLOW_TIMINGS.spinTiming}
      opacityTiming={FLOW_TIMINGS.opacityTiming}
      className={className}
    />
  );
}
