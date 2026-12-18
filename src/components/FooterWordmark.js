import { useEffect, useRef } from 'react';
import { dynamicTypeSketch } from './designCodeSketch';

export default function FooterWordmark() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const footer = host.closest('footer');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const layout = { current: { progress: 2, railWidth: 0, footerRowHeight: 0 } };
    let sketch;
    let loading = false;
    let disposed = false;
    let nearby = false;
    let frame = 0;

    function measure() {
      const { top, height } = footer.getBoundingClientRect();
      const entered = window.innerHeight - top;
      const arrival = reduced.matches || entered >= height - 1 ? 1 : Math.max(0, entered / height);
      layout.current.progress = 1 + arrival;
      layout.current.railWidth = Math.min(100, Math.max(44, host.clientWidth * .08));
    }

    function repaint() {
      frame = 0;
      if (!nearby || !sketch?.canvas) return;
      measure();
      if (host.clientWidth !== sketch.width || host.clientHeight !== sketch.height) {
        sketch.windowResized();
      } else {
        sketch.redraw();
      }
    }

    function schedule() {
      if (nearby && !frame) frame = requestAnimationFrame(repaint);
    }

    const visibility = new IntersectionObserver(async ([entry]) => {
      nearby = entry.isIntersecting;
      if (!nearby) return;
      if (loading) {
        schedule();
        return;
      }
      loading = true;
      try {
        const { default: P5 } = await import('p5');
        if (disposed) return;
        measure();
        // Like the docked homepage wordmark, this redraws as the reader scrolls.
        sketch = new P5(p => dynamicTypeSketch(p, host, () => false, layout), host);
      } catch {
        if (!disposed) host.textContent = 'Design Code';
      }
    }, { rootMargin: '200px 0px' });
    visibility.observe(host);
    const resize = new ResizeObserver(schedule);
    resize.observe(host);
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    reduced.addEventListener('change', schedule);
    return () => {
      disposed = true;
      visibility.disconnect();
      resize.disconnect();
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      reduced.removeEventListener('change', schedule);
      cancelAnimationFrame(frame);
      sketch?.remove();
    };
  }, []);

  return <div ref={hostRef} className="footer-wordmark" aria-hidden="true" />;
}
