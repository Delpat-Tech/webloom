'use client';

import { useEffect, useRef } from 'react';

/**
 * Desktop cursor for the Home story: a precise dot plus a ring that trails behind,
 * stretches with speed, opens up over anything clickable (with a one-word label),
 * and draws a progress arc while the visitor presses and holds.
 * Only mounts for a fine pointer without reduced motion; phones never see it.
 */
export default function MachineCursor() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGSVGElement>(null);
  const dotEl = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = root.current;
    if (!fine || reduced || !el) return;

    const html = document.documentElement;
    html.classList.add('dp-cursor');
    el.style.display = 'block';

    let x = -100, y = -100; // pointer
    let rx = -100, ry = -100; // ring, trailing
    let grow = 1, growTo = 1;
    let raf = 0;
    let seen = false;

    const frame = () => {
      raf = 0;
      const vx = x - rx, vy = y - ry;
      rx += vx * 0.2;
      ry += vy * 0.2;
      grow += (growTo - grow) * 0.2;
      const speed = Math.min(Math.hypot(vx, vy) / 90, 0.45);
      const ang = Math.atan2(vy, vx);
      if (dotEl.current) dotEl.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) {
        ring.current.style.transform =
          `translate3d(${rx}px, ${ry}px, 0) rotate(${ang}rad) scale(${(1 + speed) * grow}, ${(1 - speed * 0.6) * grow}) rotate(${-ang}rad)`;
      }
      if (label.current) label.current.style.transform = `translate3d(${rx + 26 * grow}px, ${ry}px, 0)`;
      if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1 || Math.abs(growTo - grow) > 0.01) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      x = e.clientX;
      y = e.clientY;
      if (!seen) {
        seen = true;
        rx = x;
        ry = y;
        el.classList.add('is-shown');
      }
      kick();
    };
    const onOver = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.('a, button, [role="button"], [data-cursor]');
      const text = t ? t.getAttribute('data-cursor') || '' : '';
      growTo = t ? 1.7 : 1;
      el.classList.toggle('is-over', Boolean(t));
      if (label.current) {
        label.current.textContent = text;
        label.current.style.opacity = text ? '1' : '0';
      }
      kick();
    };
    const onDown = () => el.classList.add('is-holding');
    const onUp = () => el.classList.remove('is-holding');
    const onLeave = () => el.classList.remove('is-shown');
    const onEnter = () => seen && el.classList.add('is-shown');

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    html.addEventListener('pointerleave', onLeave);
    html.addEventListener('pointerenter', onEnter);
    return () => {
      html.classList.remove('dp-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      html.removeEventListener('pointerleave', onLeave);
      html.removeEventListener('pointerenter', onEnter);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="dp-cursor-root" style={{ display: 'none' }}>
      <svg ref={ring} className="dp-cursor-ring" viewBox="-24 -24 48 48" width="48" height="48">
        <circle className="dp-cursor-circle" r="17" />
        <circle className="dp-cursor-arc" r="17" pathLength={1} transform="rotate(-90)" />
      </svg>
      <div ref={dotEl} className="dp-cursor-dot" />
      <span ref={label} className="dp-cursor-label" />
    </div>
  );
}
