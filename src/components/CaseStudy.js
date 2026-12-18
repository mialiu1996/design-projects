import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useParams, useNavigationType, Link } from 'react-router-dom';
import posthog from 'posthog-js';
import CaseStudyModel from '../models/CaseStudyModel';
import CaseStudyPresenter from '../presenters/CaseStudyPresenter';
import Footer from './Footer';
import SEO from './SEO';
import CaseStudyVisual from './CaseStudyVisual';
import UpkeptWorkflow from './UpkeptWorkflow';
import './CaseStudy.css';

// Keep existing line breaks, acronyms, and standalone "I" in section titles.
function sentenceCase(title) {
  return title.split(/(<br\s*\/?>)/i).map((part, index) => {
    if (index % 2) return part;
    return part.replace(/\b[A-Z][a-z]+/g, word => word.toLowerCase())
      .replace(/^(\s*(?:\d+\.\s*)?)([a-z])/, (_, prefix, letter) => prefix + letter.toUpperCase());
  }).join('');
}

function CaseStudy() {
  const [study, setStudy] = useState(null);
  const [nextStudy, setNextStudy] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const { id } = useParams();
  const navigationType = useNavigationType();
  useLayoutEffect(() => {
    if (navigationType === 'PUSH') {
      document.body.scrollTo({ top: 0, behavior: 'instant' });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [id, navigationType]);
  const sectionsRef = useRef([]);
  const startTimeRef = useRef(null);
  const sectionViewTimesRef = useRef({});

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    startTimeRef.current = Date.now();
    const sectionViewTimes = sectionViewTimesRef.current;

    const model = new CaseStudyModel();
    const presenter = new CaseStudyPresenter(model, {
      renderCaseStudy: (caseStudy, nextCaseStudy) => {
        setStudy(caseStudy);
        setNextStudy(nextCaseStudy);
        setNotFound(false);
        posthog.capture('case_study_viewed', {
          case_study_id: id,
          case_study_title: caseStudy.title,
          case_study_client: caseStudy.client,
          total_sections: caseStudy.sections.length,
          device_type: window.innerWidth <= 768 ? 'mobile' : 'desktop',
          viewport_width: window.innerWidth,
          viewport_height: window.innerHeight,
          user_agent: navigator.userAgent,
          timestamp: new Date().toISOString(),
        });
      },
      renderNotFound: () => {
        setStudy(null);
        setNextStudy(null);
        setNotFound(true);
        posthog.capture('case_study_not_found', {
          requested_id: id,
          device_type: window.innerWidth <= 768 ? 'mobile' : 'desktop',
        });
      },
    });

    presenter.presentCaseStudy(id);

    return () => {
      if (startTimeRef.current) {
        const timeSpent = Date.now() - startTimeRef.current;
        posthog.capture('case_study_time_spent', {
          case_study_id: id,
          time_spent_ms: timeSpent,
          time_spent_seconds: Math.round(timeSpent / 1000),
          time_spent_minutes: Math.round(timeSpent / 60000),
          section_view_times: sectionViewTimes,
          device_type: window.innerWidth <= 768 ? 'mobile' : 'desktop',
        });
      }
    };
  }, [id]);

  useEffect(() => {
    if (!study || study.id !== id || !('IntersectionObserver' in window)) return;
    const sections = sectionsRef.current.slice();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('cs-entered');
          const idx = sections.indexOf(entry.target);
          const title = study?.sections[idx]?.title || `Section ${idx + 1}`;
          if (!sectionViewTimesRef.current[idx]) {
            sectionViewTimesRef.current[idx] = { title, start_time: Date.now(), total_time: 0 };
          }
          posthog.capture('case_study_section_viewed', {
            case_study_id: id,
            section_index: idx,
            section_title: title,
            device_type: window.innerWidth <= 768 ? 'mobile' : 'desktop',
          });
        } else {
          const idx = sections.indexOf(entry.target);
          const rec = sectionViewTimesRef.current[idx];
          if (rec && rec.start_time) {
            rec.total_time += Date.now() - rec.start_time;
            rec.start_time = null;
          }
        }
      });
    }, { threshold: 0 });

    sections.forEach(section => { if (section) observer.observe(section); });
    return () => observer.disconnect();
  }, [study, id]);

  if (notFound) return (
    <div className="cs-message">
      <p>Case study not found.</p>
      <Link to="/" className="cs-back">← Back to works</Link>
    </div>
  );
  if (!study)   return <div className="cs-message cs-message--loading">Loading_</div>;

  const renderMedia = (media) => {
    if (!media?.src || media.src.endsWith('/')) return null;
    if (media.type === 'image') {
      if (media.caption) return (
        <figure className="cs-screenshot">
          <a href={media.src}>
            <img className="cs-media" src={media.src} alt={media.alt} width={media.width}
              height={media.height} loading="lazy" decoding="async" />
          </a>
          <figcaption>{media.caption}</figcaption>
        </figure>
      );
      return <img src={media.src} alt={media.alt || ''} className="cs-media" />;
    }
    if (media.type === 'video') {
      return (
        <video
          className="cs-media cs-media--video"
          aria-label={media.alt || undefined}
          poster={media.poster}
          autoPlay muted loop playsInline
          webkit-playsinline="true"
          preload="metadata"
        >
          <source src={media.src} type="video/mp4" />
        </video>
      );
    }
    return null;
  };

  const toAnchorId = (title) => (title || '').toLowerCase().replace(/\s+/g, '-');

  const BRIEF = [
    { key: 'Client',  val: study.client },
    { key: 'Design team', val: study.team },
    { key: 'Industry', val: study.industry },
    { key: 'Website', val: study.website && (
      <a href={study.website}>{new URL(study.website).hostname}</a>
    ) },
    { key: 'Role',    val: study.role },
    { key: 'Time',    val: study.time },
    { key: 'Process', val: study.process },
  ];

  const nextStudyUrl = nextStudy && `/case-study/${nextStudy.id}`;
  const seoTitle = `${study.title} — Case Study by Mia Liu`;
  const seoDescription = `${study.description} — Product design case study by Mia Liu, Product Designer at Netlight.`;

  return (
    <div className="case-study" data-study={study.id}>
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={`https://mialiu.se/case-study/${study.id}`}
        ogImage="https://mialiu.se/logo.png"
      />

      <nav className="cs-nav top-nav" aria-label="Case study navigation">
        <Link to="/" className="nav-item">Home</Link>
        {nextStudyUrl && <Link to={nextStudyUrl} className="nav-item">Next Case Study</Link>}
      </nav>

      {/* ── Header: title + metadata ────────────────────────────────────── */}
      <header className="cs-header">
        <div className="cs-inner">
          <div className="cs-header-text">
            <h1 className="cs-title">{study.title}</h1>
            <p className="cs-desc">{study.description}</p>
          </div>
          <div className="cs-brief">
            {BRIEF.filter(({ val }) => val).map(({ key, val }) => (
              <div className="cs-brief-item" key={key}>
                <span className="cs-brief-key">{key}</span>
                <span className="cs-brief-val">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* ── Hero media — full bleed ─────────────────────────────────────── */}
      {(study.videoSrc || study.imageSrc) && (
        <div className="cs-hero">
          {study.videoSrc ? (
            <video
              src={study.videoSrc}
              poster={study.videoPoster}
              aria-label={study.videoAlt}
              className="cs-hero-media"
              controls={!isMobile}
              autoPlay muted loop playsInline
              webkit-playsinline="true"
              preload="metadata"
            />
          ) : (
            <img src={study.imageSrc} alt={study.title} className="cs-hero-media" />
          )}
        </div>
      )}

      {/* ── In-progress notice ────────────────────────────────────────── */}
      {/* {study.status === 'in-progress' && (
        <div className="cs-inner">
          <div className="cs-wip-banner">
            <span className="cs-wip-mark">◼</span>
            <div className="cs-wip-text">
              <span className="cs-wip-label">DOCUMENTATION IN PROGRESS</span>
              <span className="cs-wip-detail">Full case study available on request — <a href="mailto:uxmia1996@gmail.com">uxmia1996@gmail.com</a></span>
            </div>
          </div>
        </div>
      )} */}

      {/* ── Content ────────────────────────────────────────────────────── */}
      <div className="cs-inner">
        <div className="cs-content">

          {study.sections.map((section, index) => {
            if (section.interactive === 'upkept-workflow') {
              return <UpkeptWorkflow key={section.interactive} />;
            }
            const paragraphs = (section.paragraphs || []).filter(p => p.trim());
            const title = section.title?.trim();
            const hasCopy = title || paragraphs.length > 0;
            const hasGallery = Boolean(section.gallery?.length);
            const media = hasGallery ? section.gallery.map(slide => slide.type === 'video' ? (
              <video key={slide.src} className="cs-media" src={slide.src} aria-label={slide.alt}
                poster={slide.poster} controls playsInline preload={slide.poster ? 'none' : 'metadata'} />
            ) : slide.caption ? (
              <React.Fragment key={slide.src}>{renderMedia(slide)}</React.Fragment>
            ) : (
              <a key={slide.src} href={slide.src}>
                <img className="cs-media" src={slide.src} alt={slide.alt} width={slide.width} height={slide.height} />
              </a>
            )) : renderMedia(section.media);
            if (!hasCopy && !media) return null;

            return (
              <section
                key={study.id + index}
                className={['cs-section', !hasCopy && 'cs-section--full', section.textOnly && 'cs-section--text'].filter(Boolean).join(' ')}
                ref={el => (sectionsRef.current[index] = el)}
                id={toAnchorId(title) || undefined}
              >
                {hasCopy && (
                  <div className="cs-section-text">
                    {title && (
                      <h2 className="cs-section-title" dangerouslySetInnerHTML={{ __html: sentenceCase(title) }} />
                    )}
                    {paragraphs.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: p }} />)}
                  </div>
                )}
                {!section.textOnly && <div className={hasGallery ? 'cs-section-gallery' : 'cs-section-media'}>
                  {media || <CaseStudyVisual study={study} section={section} />}
                </div>}
              </section>
            );
          })}

          {/* ── Footer ───────────────────────────────────────────────── */}
          <Footer animated />
        </div>
      </div>
    </div>
  );
}

export default CaseStudy;
