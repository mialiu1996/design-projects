import React from 'react';

// Supplemental figures for sections that have no image or video of their own.
export default function CaseStudyVisual({ study, section }) {
  const title = section.title?.trim();
  if (section.cards) {
    return (
      <dl className="cs-info-cards">
        {section.cards.map(card => (
          <div key={card.title}>
            <dt>{card.title}</dt>
            <dd>{card.detail}</dd>
          </div>
        ))}
      </dl>
    );
  }
  if (section.metric) {
    return (
      <figure className="cs-figure cs-research-figure">
        <strong>{section.metric.value}</strong>
        <figcaption>{section.metric.caption}</figcaption>
      </figure>
    );
  }
  if (section.steps) {
    return (
      <ol className="cs-figure cs-findings" aria-label="Design workflow">
        {section.steps.map(step => <li key={step}>{step}</li>)}
      </ol>
    );
  }
  if (study.id === 'bbc' && title === 'Final Solution & Impact') {
    return (
      <figure className="cs-figure cs-price-figure" aria-label="Price slider illustration showing a price within the recommended range">
        <div className="cs-price-track" aria-hidden="true"><i /></div>
        <figcaption className="cs-price-range">
          <span>Below</span><strong>Within range</strong><span>Above</span>
        </figcaption>
      </figure>
    );
  }
  if (study.id === 'bbc' && title === 'Research & Discovery') {
    return (
      <figure className="cs-figure cs-research-figure">
        <strong>6</strong><figcaption>Moderated user tests with drivers in France</figcaption>
      </figure>
    );
  }

  // Draw the section's own named findings as a diagram where the author
  // has introduced them with a short label followed by an explanation.
  const labels = (section.paragraphs || []).flatMap(paragraph => {
    const match = paragraph.trim().match(/^(?:•\s*|\d+\.\s*)?([^<>:]{2,55}):\s+\S/);
    return match ? [match[1]] : [];
  });
  if (labels.length >= 2) {
    return (
      <div className="cs-figure cs-findings" aria-hidden="true">
        {labels.map((label, index) => <span key={index}>{label}</span>)}
      </div>
    );
  }

  if (study.id === 'scania-helpcenter') {
    return <img className="cs-media" src={process.env.PUBLIC_URL + '/media/images/scania-helpcenter-home.png'} alt="Scania Help Center homepage" loading="lazy" />;
  }
  const image = study.sections.find(item => item.media?.type === 'image' && item.media.src && !item.media.src.endsWith('/'))?.media;
  const src = image?.src || study.imageSrc;
  if (src) return <img className="cs-media" src={src} alt={image?.alt || ''} loading="lazy" />;

  // Sparse or upcoming studies can still illustrate their actual process.
  const steps = study.process?.split('→').map(step => step.trim()).filter(Boolean);
  return (
    <div className="cs-figure cs-findings" aria-hidden="true">
      {(steps?.length ? steps : [study.title]).map((step, index) => <span key={index}>{step}</span>)}
    </div>
  );
}
