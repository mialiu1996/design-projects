import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Footer from './Footer';
import { dynamicTypeSketch, easeBetween } from './designCodeSketch';
import './Intro.css';

const SCROLL_LENGTH = 1.7;
// Only a document opened on the homepage gets an entrance sequence.
let homeEntranceAvailable = window.location.pathname === '/' && !window.location.hash;

function HomeEntrance({ gridReady, onFinish }) {
  const [introComplete, setIntroComplete] = useState(false);
  const holdTimer = useRef(null);

  const holdWordmark = (event) => {
    if (event.animationName !== 'entrance-laugh') return;
    holdTimer.current = window.setTimeout(() => setIntroComplete(true), 220);
  };

  useEffect(() => {
    const root = document.getElementById('root');
    root.setAttribute('inert', '');
    // Keep the portfolio accessible even if the sketch download stalls.
    const timeout = window.setTimeout(onFinish, 8000);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      if (reduced.matches) setIntroComplete(true);
    };
    syncPreference();
    reduced.addEventListener('change', syncPreference);
    return () => {
      root.removeAttribute('inert');
      window.clearTimeout(timeout);
      window.clearTimeout(holdTimer.current);
      reduced.removeEventListener('change', syncPreference);
    };
  }, [onFinish]);

  useEffect(() => {
    if (introComplete && gridReady) onFinish();
  }, [gridReady, introComplete, onFinish]);

  return createPortal(
    <div className="home-entrance" role="status" aria-label="Loading portfolio">
      <div className="entrance-line" aria-hidden="true">
        <span className="entrance-design">
          <span className="entrance-initial">D</span>
          <span className="entrance-echo">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} style={{ '--index': index }}>D</span>
            ))}
          </span>
          <span>esign</span>
        </span>
        <span className="entrance-code" onAnimationEnd={holdWordmark}>
          <span className="entrance-brace">Code</span>
        </span>
      </div>
    </div>,
    document.body
  );
}

function WorkDirectory({ projects, isMobile }) {
  const sheet = useRef(null);
  if (!projects.length) return null;

  const directory = (
    <header className="work-directory">
      <div className="work-directory-heading">
        <h2 id="work-directory-title">Selected Works from Mia's design <span>[{projects.length}]</span></h2>
        {isMobile && <button type="button" className="index-close" onClick={() => sheet.current.close()}>Close</button>}
      </div>
      <ol className="work-directory-list" aria-label="Selected work index">
        {projects.map((project, index) => {
          const [title, year] = project.alt.split('|||').map(part => part.trim());
          return (
            <li key={project.id}>
              <a href={`#project-${project.id}`} onClick={() => sheet.current?.close()}>
                <span className="work-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="work-name">{title}</span>
                <span className="work-year">{year}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </header>
  );
  if (!isMobile) return directory;
  return createPortal(
    <>
      <button type="button" className="index-trigger" aria-haspopup="dialog" aria-controls="work-index-sheet"
        onClick={() => sheet.current.showModal()}>Index</button>
      <dialog id="work-index-sheet" className="work-index-sheet" ref={sheet} aria-labelledby="work-directory-title"
        onClick={event => { if (event.target === sheet.current) sheet.current.close(); }}>
        {directory}
      </dialog>
    </>,
    document.getElementById('root')
  );
}

function Intro({ children, projects = [], isMobile }) {
  const [showEntrance, setShowEntrance] = useState(() => homeEntranceAvailable);
  useEffect(() => { homeEntranceAvailable = false; }, []);
  const [gridReady, setGridReady] = useState(false);
  const finishEntrance = useCallback(() => {
    setShowEntrance(false);
  }, []);
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const footerRef = useRef(null);
  const canvasRef = useRef(null);
  const dockedRef = useRef(false);
  const syncMotion = useRef(null);
  const layout = useRef({ progress: 0, railWidth: 0, footerRowHeight: 0 });
  useEffect(() => {
    const host = canvasRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let sketch;
    let disposed = false;
    let inView = true;
    const shouldAnimate = () => !disposed && inView && !document.hidden && !reduced.matches && !dockedRef.current;
    const updateMotion = () => {
      if (!sketch?.canvas) return;
      if (shouldAnimate()) sketch.loop();
      else {
        sketch.noLoop();
        sketch.redraw();
      }
    };
    syncMotion.current = updateMotion;

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateMotion();
    });
    observer.observe(host);
    reduced.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateMotion);

    import('p5').then(({ default: P5 }) => {
      if (!disposed) sketch = new P5(p => dynamicTypeSketch(p, host, shouldAnimate, layout, () => {
        if (!disposed) setGridReady(true);
      }), host);
    }).catch(() => {
      if (!disposed) finishEntrance();
    });

    return () => {
      disposed = true;
      observer.disconnect();
      reduced.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateMotion);
      syncMotion.current = null;
      sketch?.remove();
    };
  }, [finishEntrance]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let target = 0;
    let lastTime = 0;

    const paint = (progress) => {
      const wasInFooter = layout.current.progress > 1;
      layout.current.progress = progress;
      section.style.setProperty('--squeeze', easeBetween(progress, .18, 1));
      section.style.setProperty('--unfurl', easeBetween(progress, .35, 1));
      section.toggleAttribute('data-squeezing', progress > 0 && progress < 1);
      const docked = progress >= 1;
      const changed = dockedRef.current !== docked;
      dockedRef.current = docked;
      section.toggleAttribute('data-docked', docked);
      if (changed || wasInFooter || progress > 1 || reduced.matches) syncMotion.current?.();
    };
    const settle = (time) => {
      frame = 0;
      const delta = Math.min(64, time - lastTime);
      lastTime = time;
      const remaining = target - layout.current.progress;
      if (reduced.matches || Math.abs(remaining) < .0005) {
        paint(target);
        return;
      }
      paint(layout.current.progress + remaining * (1 - Math.exp(-delta / 120)));
      frame = requestAnimationFrame(settle);
    };
    const readTarget = () => {
      // The stage sticks below the navigation within the scrolling sequence.
      const stickyTop = parseFloat(getComputedStyle(stage).top);
      if (!Number.isFinite(stickyTop)) return 0;
      const scrolled = stickyTop - section.getBoundingClientRect().top;
      const footer = footerRef.current.getBoundingClientRect();
      const entered = window.innerHeight - footer.top;
      if (entered > 0) {
        const arrival = entered >= footer.height - 1 ? 1 : entered / footer.height;
        return 1 + (reduced.matches ? Number(arrival >= 1) : arrival);
      }
      const run = Math.min(stage.clientHeight * SCROLL_LENGTH, Math.max(1, scrolled - entered));
      const fraction = Math.max(0, Math.min(1, scrolled / run));
      return reduced.matches ? Number(fraction >= 1) : fraction;
    };
    const schedule = () => {
      target = readTarget();
      if (!frame && target !== layout.current.progress) {
        lastTime = performance.now();
        frame = requestAnimationFrame(settle);
      }
    };
    layout.current.isMobile = isMobile;
    if (isMobile) {
      paint(0);
      syncMotion.current?.();
      return;
    }
    const footerRow = footerRef.current.querySelector('.footer-bottom-row');
    const measure = () => {
      layout.current.footerRowHeight = footerRow.offsetHeight;
      layout.current.railWidth = section.querySelector('.grid-fold').offsetWidth;
      target = readTarget();
      paint(target);
    };
    measure();
    // Applying scroll styles can resize the gallery. Let the browser finish
    // delivering resize notifications before updating that layout.
    let resizeFrame = 0;
    let needsMeasure = false;
    const queueResize = (measureLayout) => {
      needsMeasure ||= measureLayout;
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (needsMeasure) measure();
        else schedule();
        needsMeasure = false;
      });
    };
    const observer = new ResizeObserver(entries => {
      queueResize(entries.some(entry => entry.target === footerRow));
    });
    observer.observe(section);
    observer.observe(footerRow);
    const onWindowResize = () => queueResize(true);
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', onWindowResize);
    reduced.addEventListener('change', schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(resizeFrame);
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', onWindowResize);
      reduced.removeEventListener('change', schedule);
    };
  }, [isMobile]);

  return (
    <div className="work-sequence" ref={sectionRef}>
      {showEntrance && <HomeEntrance gridReady={gridReady} onFinish={finishEntrance} />}
      <section className="grid-stage" aria-label="Introduction" ref={stageRef}>
        <div className="grid-fold">
          <h1 className="hero-canvas" ref={canvasRef}><span className="hero-accessible-title">Design Code</span></h1>
        </div>
      </section>
      <WorkDirectory projects={projects} isMobile={isMobile} />
      {children}
      <div className="work-footer" ref={footerRef}><Footer /></div>
    </div>
  );
}

export default Intro;
