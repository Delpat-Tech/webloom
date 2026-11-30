'use client';

import React from 'react';
import type { NextPage } from 'next';
import dynamic from 'next/dynamic';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Loader from '@/components/ui/Loader';
import Button from '@/components/ui/Button';
import PageBackdrop from '@/components/ui/PageBackdrop';
import { machine } from '@/components/three/machineStore';
import MachineLabels from '@/components/three/MachineLabels';
import MachineCursor from '@/components/three/MachineCursor';
import { ENGINE_CHIPS, PROJECTS, STAGE_LABELS } from '@/components/three/story';
import { testAnalytics } from '@/utils/testAnalytics';

// One WebGL canvas for the whole page, loaded client-side only.
const MachineCanvas = dynamic(() => import('@/components/three/MachineCanvas'), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** The case study in the spotlight, as one line. */
function SpotLine() {
  const [spot, setSpot] = useState(machine.spot);
  useEffect(() => machine.subscribeSpot(() => setSpot(machine.spot)), []);
  const p = PROJECTS[spot] ?? PROJECTS[0];
  return (
    <Link href={p.href} data-cursor="Read" className="group pointer-events-auto inline-block text-center">
      <span className="block text-xl md:text-2xl font-semibold text-foreground">{p.name}</span>
      <span className="text-sm md:text-base text-muted-foreground">
        {p.metric}
        <ArrowRight className="ml-2 inline h-4 w-4 text-primary transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

/** Where you are in the story: a counter, bottom left. */
function Progress() {
  const [n, setN] = useState(machine.stage);
  useEffect(() => machine.subscribeStage(() => setN(machine.stage)), []);
  return (
    <p className="absolute bottom-5 left-6 md:left-10 text-[10px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
      <span className="text-foreground">0{n + 1}</span>
      <span className="mx-2 inline-block h-px w-6 bg-border align-middle" />
      {STAGE_LABELS[n]}
    </p>
  );
}

const HomePage: NextPage = () => {
  const [showLoader, setShowLoader] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    setWebgl(hasWebGL());
  }, []);

  useEffect(() => {
    // Show the loader only on the first visit or a refresh
    const isFirstVisit = sessionStorage.getItem('homePageVisited') === null;
    const isPageRefresh =
      !sessionStorage.getItem('navigationType') ||
      sessionStorage.getItem('navigationType') === 'refresh' ||
      (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'reload';

    if (isFirstVisit || isPageRefresh) {
      setShowLoader(true);
      setLoaderGone(false);
      const timer = setTimeout(() => setShowLoader(false), 1500);
      sessionStorage.setItem('homePageVisited', 'true');
      sessionStorage.setItem('navigationType', 'refresh');
      return () => clearTimeout(timer);
    }
    setShowLoader(false);
    setLoaderGone(true);
  }, []);

  useEffect(() => {
    if (sessionStorage.getItem('homePageVisited')) {
      sessionStorage.setItem('navigationType', 'navigation');
    }
  }, []);

  const handleFadeOut = useCallback(() => setLoaderGone(true), []);

  useEffect(() => {
    if (loaderGone) return;
    const failSafeTimer = setTimeout(() => setLoaderGone(true), 2500);
    return () => clearTimeout(failSafeTimer);
  }, [loaderGone]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const t = setTimeout(() => testAnalytics(), 2000);
      return () => clearTimeout(t);
    }
  }, []);

  // Header reads this flag to stay hidden behind the loader
  useEffect(() => {
    document.documentElement.setAttribute('data-loader-active', 'true');
  }, []);
  useEffect(() => {
    if (showLoader) document.documentElement.setAttribute('data-loader-active', 'true');
    else document.documentElement.removeAttribute('data-loader-active');
  }, [showLoader]);

  // Clear any highlight when leaving the page
  useEffect(() => () => machine.setHover(-1), []);

  const grad = 'bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent';
  const big = 'text-halo font-bold tracking-tight leading-[1.02] text-foreground';
  const small = 'text-halo text-base md:text-lg text-muted-foreground leading-relaxed';

  // With WebGL the story is one pinned screen and the canvas fades each line in and out.
  // Without it, the same lines simply stack as a normal page.
  const pinned = webgl;
  const cap = (i: number) => ({
    ref: (el: HTMLDivElement | null) => {
      if (el) machine.labels.set(`c${i}`, el);
      else machine.labels.delete(`c${i}`);
    },
    style: pinned ? { opacity: 0, visibility: 'hidden' as const } : undefined,
    className: pinned ? 'pointer-events-none absolute inset-0 will-change-transform' : 'relative py-20 px-6 text-center',
  });
  // position classes apply only on the pinned stage
  const at = (cls: string) => (pinned ? `absolute ${cls}` : 'mx-auto max-w-2xl');

  return (
    <div className="relative overflow-x-clip">
      {!loaderGone && <Loader show={showLoader} onFadeOut={handleFadeOut} />}
      <div className={loaderGone ? 'animate-fade-in' : 'opacity-0 pointer-events-none select-none'}>
        <PageBackdrop />
        {webgl && loaderGone && <MachineCanvas />}
        {webgl && loaderGone && <MachineLabels />}
        {webgl && loaderGone && <MachineCursor />}

        {/* One tall track to scroll through; the screen itself stays put. */}
        <div data-story className="relative" style={pinned ? { height: '760svh' } : undefined}>
          <div className={pinned ? 'sticky top-0 h-[100svh] overflow-hidden' : ''}>
            {/* 01 the tangle: the line sits low, under the knot */}
            <div {...cap(0)}>
              <div className={at('inset-x-0 bottom-[13svh] px-6 text-center')}>
                <h1 className={`${big} text-[2.7rem] sm:text-6xl lg:text-8xl`}>
                  Every idea starts <span className={grad}>as a tangle.</span>
                </h1>
                <p className={`${small} mt-4`}>Delpat is two founders who build software for other founders.</p>
              </div>
            </div>

            {/* 02 one thread: the line stands beside it */}
            <div {...cap(1)}>
              <div className={at('left-6 top-[24svh] max-w-[62%] md:left-[9%] md:top-[34svh] md:max-w-[34%]')}>
                <h2 className={`${big} text-4xl sm:text-5xl lg:text-7xl`}>
                  We pull it into <span className={grad}>one thread.</span>
                </h2>
                <p className={`${small} mt-4`}>One scope. One fixed price. Agreed before any code.</p>
              </div>
            </div>

            {/* 03 three ways: the line sits above the strings */}
            <div {...cap(2)}>
              <div className={at('inset-x-0 top-[15svh] px-6 text-center')}>
                <h2 className={`${big} text-4xl sm:text-5xl lg:text-7xl`}>
                  Three ways <span className={grad}>we build.</span>
                </h2>
                {!webgl && (
                  <ul className="mt-6 flex flex-wrap justify-center gap-3">
                    {ENGINE_CHIPS.map((e) => (
                      <li key={e.label}>
                        <Link href={e.href} className="rounded-full border border-border px-4 py-2 text-sm text-foreground">
                          {e.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* 04 the weave: the line sits in the top corner, clear of the cloth */}
            <div {...cap(3)}>
              <div className={at('left-6 right-6 top-[14svh] md:left-[8%] md:right-auto md:top-[30svh] md:max-w-[30%]')}>
                <h2 className={`${big} text-4xl sm:text-5xl lg:text-6xl`}>
                  Row by row. <span className={grad}>A demo every week.</span>
                </h2>
                <Link
                  href="/how-we-work"
                  data-cursor="Open"
                  className="group pointer-events-auto mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                >
                  How we work
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* 05 proof: the line on top, the spotlighted result underneath */}
            <div {...cap(4)}>
              <div className={at('inset-x-0 top-[13svh] px-6 text-center')}>
                <h2 className={`${big} text-4xl sm:text-5xl lg:text-6xl`}>
                  Numbers, <span className={grad}>not promises.</span>
                </h2>
              </div>
              <div className={at('inset-x-0 bottom-[9svh] px-6 text-center')}>
                <SpotLine />
              </div>
            </div>

            {/* 06 your turn: the mark in the cloth, the line and the button under it */}
            <div {...cap(5)}>
              <div className={at('inset-x-0 bottom-[10svh] px-6 text-center')}>
                <h2 className={`${big} text-4xl sm:text-5xl lg:text-7xl`}>
                  Bring us your <span className={grad}>loose end.</span>
                </h2>
                <div className="pointer-events-auto mt-7 inline-block">
                  <Button
                    href="/contact"
                    variant="gradient-monotone"
                    className="px-8 py-4 text-base md:text-lg font-semibold rounded-2xl inline-flex items-center gap-3"
                  >
                    Book a Discovery Call
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </div>

            {pinned && <Progress />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
