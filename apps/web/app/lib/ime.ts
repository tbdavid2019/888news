import { useCallback, useRef } from "react";
import type { CompositionEventHandler, FocusEventHandler, FormEventHandler, KeyboardEventHandler } from "react";

// Safari fires `compositionend` before the committing `keydown` (Enter) event with `isComposing: false`.
// Keeping a short grace window after `compositionend` blocks that accidental Enter without affecting real follow-up submits.
export const IME_END_GRACE_MS = 50;

export interface ImeCompositionState {
  composing: boolean;
  lastCompositionEndAt: number;
}

export function createImeCompositionState(): ImeCompositionState {
  return { composing: false, lastCompositionEndAt: -Infinity };
}

export interface KeyboardEventLike {
  key?: string;
  code?: string;
  keyCode?: number;
  isComposing?: boolean;
  target?: unknown;
  nativeEvent?: {
    key?: string;
    code?: string;
    keyCode?: number;
    isComposing?: boolean;
  };
}

function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function isEnterKey(event: KeyboardEventLike): boolean {
  const native = event.nativeEvent ?? event;
  return native.key === "Enter" || native.code === "Enter" || native.code === "NumpadEnter";
}

export function isTextAreaTarget(target: unknown): boolean {
  if (!target || typeof target !== "object") return false;
  if (typeof HTMLTextAreaElement !== "undefined" && target instanceof HTMLTextAreaElement) return true;
  return (target as { tagName?: string }).tagName?.toUpperCase() === "TEXTAREA";
}

/**
 * Returns true if the keyboard event is part of an active IME composition
 * (or immediately follows `compositionend` within `IME_END_GRACE_MS` to guard Safari's event order).
 */
export function isImeComposing(
  event: KeyboardEventLike,
  state?: Pick<ImeCompositionState, "composing" | "lastCompositionEndAt">,
  now: number = nowMs(),
): boolean {
  const native = event.nativeEvent ?? event;
  if (native.isComposing || native.keyCode === 229 || native.key === "Process") {
    return true;
  }
  if (!state) return false;
  if (state.composing) return true;
  return now - state.lastCompositionEndAt < IME_END_GRACE_MS;
}

/**
 * Returns true when an Enter keydown inside a `<form>` should be suppressed because IME is composing.
 * Skips `<textarea>` targets because Enter inserts a newline there rather than implicitly submitting the form.
 */
export function shouldPreventImeFormEnter(
  event: KeyboardEventLike,
  state?: Pick<ImeCompositionState, "composing" | "lastCompositionEndAt">,
  now: number = nowMs(),
): boolean {
  if (isTextAreaTarget(event.target)) return false;
  return isEnterKey(event) && isImeComposing(event, state, now);
}

export function useImeComposition() {
  const stateRef = useRef<ImeCompositionState>(createImeCompositionState());

  const onCompositionStart = useCallback(() => {
    stateRef.current.composing = true;
  }, []);

  const onCompositionEnd = useCallback(() => {
    stateRef.current.composing = false;
    stateRef.current.lastCompositionEndAt = nowMs();
  }, []);

  const onBlur = useCallback(() => {
    stateRef.current.composing = false;
  }, []);

  const isComposing = useCallback((event: KeyboardEventLike) => {
    return isImeComposing(event, stateRef.current);
  }, []);

  return {
    stateRef,
    onCompositionStart,
    onCompositionEnd,
    onBlur,
    isComposing,
  };
}

export function useImeInputProps<T extends HTMLElement = HTMLInputElement>(handlers?: {
  onKeyDown?: KeyboardEventHandler<T>;
  onCompositionStart?: CompositionEventHandler<T>;
  onCompositionEnd?: CompositionEventHandler<T>;
  onBlur?: FocusEventHandler<T>;
}) {
  const ime = useImeComposition();

  return {
    onCompositionStart: ((e) => {
      ime.onCompositionStart();
      handlers?.onCompositionStart?.(e);
    }) satisfies CompositionEventHandler<T>,
    onCompositionEnd: ((e) => {
      ime.onCompositionEnd();
      handlers?.onCompositionEnd?.(e);
    }) satisfies CompositionEventHandler<T>,
    onBlur: ((e) => {
      ime.onBlur();
      handlers?.onBlur?.(e);
    }) satisfies FocusEventHandler<T>,
    onKeyDown: ((e) => {
      if (isEnterKey(e) && ime.isComposing(e)) {
        e.preventDefault();
        return;
      }
      handlers?.onKeyDown?.(e);
    }) satisfies KeyboardEventHandler<T>,
  };
}

export function useImeFormProps<T extends HTMLElement = HTMLFormElement>(handlers?: {
  onSubmit?: FormEventHandler<T>;
  onKeyDown?: KeyboardEventHandler<T>;
  onCompositionStart?: CompositionEventHandler<T>;
  onCompositionEnd?: CompositionEventHandler<T>;
  onBlur?: FocusEventHandler<T>;
}) {
  const ime = useImeComposition();

  return {
    onCompositionStart: ((e) => {
      ime.onCompositionStart();
      handlers?.onCompositionStart?.(e);
    }) satisfies CompositionEventHandler<T>,
    onCompositionEnd: ((e) => {
      ime.onCompositionEnd();
      handlers?.onCompositionEnd?.(e);
    }) satisfies CompositionEventHandler<T>,
    onBlur: ((e) => {
      ime.onBlur();
      handlers?.onBlur?.(e);
    }) satisfies FocusEventHandler<T>,
    onKeyDown: ((e) => {
      if (shouldPreventImeFormEnter(e, ime.stateRef.current)) {
        e.preventDefault();
        return;
      }
      handlers?.onKeyDown?.(e);
    }) satisfies KeyboardEventHandler<T>,
    onSubmit: ((e) => {
      if (ime.stateRef.current.composing) {
        e.preventDefault();
        return;
      }
      handlers?.onSubmit?.(e);
    }) satisfies FormEventHandler<T>,
  };
}
