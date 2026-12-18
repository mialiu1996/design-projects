import React, { useEffect, useState } from 'react';
import './UpkeptWorkflow.css';

const workflowDirectory = process.env.PUBLIC_URL + '/media/upkept-asset';

export default function UpkeptWorkflow() {
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    import(/* webpackIgnore: true */ workflowDirectory + '/design-workflow.js')
      .catch(() => setLoadFailed(true));
  }, []);

  return (
    <section className="upkept-workflow" id="design-workflow" aria-label="Agentic design workflow">
      {loadFailed
        ? <a href={workflowDirectory + '/design-flow.html'}>Open the interactive workflow</a>
        : <upkept-design-workflow />}
    </section>
  );
}
