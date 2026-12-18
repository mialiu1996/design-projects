import React, { useEffect, useRef } from 'react';
import './UpkeptWorkflow.css';

export default function UpkeptWorkflow() {
  const sizeObserver = useRef(null);
  const updateSize = useRef(null);

  function fitContent(event) {
    const frame = event.currentTarget;
    const content = frame.contentDocument?.querySelector('.wrap');
    if (!content) return;

    sizeObserver.current?.disconnect();
    const resize = () => {
      // Base the layout on the outer viewport so shorter step details can shrink again.
      content.style.setProperty('--flow-viewport', getComputedStyle(frame).minHeight);
      frame.style.height = Math.ceil(content.getBoundingClientRect().height) + 'px';
    };
    updateSize.current = resize;
    resize();
    sizeObserver.current = new ResizeObserver(resize);
    sizeObserver.current.observe(content);
    sizeObserver.current.observe(frame);
  }

  useEffect(() => {
    const handleResize = () => updateSize.current?.();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      sizeObserver.current?.disconnect();
    };
  }, []);

  return (
    <section className="upkept-workflow" id="design-workflow" aria-label="Agentic design workflow">
      <iframe
        title="Upkept agentic design flow"
        src={process.env.PUBLIC_URL + '/media/upkept-asset/design-flow.html'}
        loading="lazy"
        onLoad={fitContent}
      />
    </section>
  );
}
