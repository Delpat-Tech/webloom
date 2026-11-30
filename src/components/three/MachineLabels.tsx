'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { machine } from './machineStore';
import { ENGINE_CHIPS, MILESTONES, PROJECTS } from './story';

const chip =
  'absolute left-0 top-0 whitespace-nowrap rounded-full border border-border bg-card/85 px-3 py-1.5 text-[11px] md:text-xs font-medium text-foreground shadow-sm backdrop-blur-md will-change-transform [transition:opacity_.3s_ease,border-color_.2s_ease,background-color_.2s_ease]';
const dot = 'mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle';

/**
 * Labels pinned to points in the 3D scene. The canvas owns their position and
 * opacity (it writes straight to each element), so nothing here re-renders per frame.
 */
export default function MachineLabels() {
  const [spot, setSpot] = useState(machine.spot);
  useEffect(() => machine.subscribeSpot(() => setSpot(machine.spot)), []);
  useEffect(
    () => () => {
      // each label removes itself through its ref; the map also holds the page's captions
      machine.spotLock = -1;
    },
    []
  );

  const reg = (key: string) => (el: HTMLElement | null) => {
    if (el) machine.labels.set(key, el);
    else machine.labels.delete(key);
  };
  const hidden = { opacity: 0, visibility: 'hidden' as const };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {ENGINE_CHIPS.map((e, i) => (
        <Link
          key={e.label}
          href={e.href}
          ref={reg(`e${i}`)}
          style={hidden}
          data-cursor="Open"
          onMouseEnter={() => machine.setHover(i)}
          onMouseLeave={() => machine.setHover(-1)}
          onFocus={() => machine.setHover(i)}
          onBlur={() => machine.setHover(-1)}
          className={`${chip} hover:border-primary hover:bg-card`}
        >
          <span className={`${dot} ${i === 2 ? 'bg-accent' : 'bg-secondary'}`} />
          {e.label}
        </Link>
      ))}

      {MILESTONES.map((m, i) => (
        <div key={m.when} ref={reg(`m${i}`)} style={hidden} className={chip}>
          <span className={`${dot} bg-secondary`} />
          <span className="text-primary">{m.when}</span>
          <span className="mx-1.5 text-muted-foreground">·</span>
          {m.what}
        </div>
      ))}

      {PROJECTS.map((p, i) => {
        const on = i === spot;
        return (
          <Link
            key={p.name}
            href={p.href}
            ref={reg(`p${i}`)}
            style={hidden}
            data-cursor="Read"
            onMouseEnter={() => {
              machine.spotLock = i;
              machine.setSpot(i);
            }}
            onMouseLeave={() => {
              machine.spotLock = -1;
            }}
            className={`${chip} ${on ? 'z-10 border-primary bg-card' : 'hover:border-primary'}`}
          >
            <span className={`${dot} ${'own' in p ? 'bg-accent' : 'bg-secondary'}`} />
            {p.name}
          </Link>
        );
      })}
    </div>
  );
}
