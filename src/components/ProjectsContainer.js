import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import posthog from 'posthog-js';
import { saveScroll, restoreScroll } from '../hooks/useScrollRestoration';
import ProjectModel from '../models/ProjectModel';
import ProjectPresenter from '../presenters/ProjectPresenter';
import Intro from './Intro';
import './ProjectsContainer.css';

const DESIGN_QUOTES = [
  { text: 'Details are not the details.\nThey make the design.', attr: '— Charles Eames' },
  { text: 'Less,\nbut better.', attr: '— Dieter Rams' },
  { text: 'Good design is\nas little design\nas possible.', attr: '— Dieter Rams' },
  { text: 'Design is not\nhow it looks.\nDesign is how\nit works.', attr: '— Steve Jobs' },
  { text: 'Simplicity is the\nultimate sophistication.', attr: '— Leonardo da Vinci' },
  { text: 'Form follows\nfunction.', attr: '— Louis Sullivan' },
];

const CATEGORIES = [
  { key: 'client',      label: '[◼ Selected_Work]',         displayLabel: 'Client Work' },
];

function generateLayout(count, featuredFirst = false) {
  const FULL    = { span: 'full',    class: 'project-full' };
  const HALF    = { span: 'half',    class: 'project-half' };
  const REGULAR = { span: 'regular', class: 'project-regular' };

  const ROW_TEMPLATES = [
    [FULL],
    [HALF, REGULAR],
    [REGULAR, HALF],
    [REGULAR, REGULAR, REGULAR],
  ];

  const layouts = [];
  let i = 0;
  let rowIndex = 0;

  if (featuredFirst) {
    layouts.push(FULL);
    i = 1;
    rowIndex = 1;
  }

  while (i < count) {
    const template = ROW_TEMPLATES[rowIndex % ROW_TEMPLATES.length];
    for (const item of template) {
      if (i >= count) break;
      layouts.push(item);
      i++;
    }
    rowIndex++;
  }

  return layouts;
}

function getQuote(projectId) {
  const hash = String(projectId).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return DESIGN_QUOTES[hash % DESIGN_QUOTES.length];
}

function ProjectPlaceholder({ projectId }) {
  const quote = getQuote(projectId);
  return (
    <div className="project-placeholder">
      <span className="project-placeholder-mark">◼</span>
      <blockquote className="project-placeholder-quote">
        {quote.text.split('\n').map((line, i) => (
          <span key={i}>{line}<br /></span>
        ))}
      </blockquote>
      <cite className="project-placeholder-attr">{quote.attr}</cite>
    </div>
  );
}

function ProjectListItem({ project, imageErrors, onImageError, onProjectClick, onTagClick }) {
  const [title, year] = project.alt.split('|||').map(part => part.trim());
  const [videoFailed, setVideoFailed] = useState(false);
  const poster = project.type === 'video' ? project.src.replace(/\.mp4$/, '.jpg') : undefined;
  return (
    <article className="mobile-project" id={`project-${project.id}`}>
      <Link to={`/case-study/${project.id}`} state={{ fromPortfolio: true }}
        onClick={() => onProjectClick(project, 'list')}>
        <div className="mobile-project-cover">
          {imageErrors[project.id] ? (
            <ProjectPlaceholder projectId={project.id} />
          ) : project.type === 'image' || videoFailed ? (
            <img src={poster || project.src} alt="" loading="lazy" onError={() => onImageError(project.id)} />
          ) : (
            <video data-src={project.src} poster={poster} muted loop playsInline preload="none"
              onError={() => setVideoFailed(true)} />
          )}
        </div>
        <div className="mobile-project-caption">
          <h3>{title}</h3>
          {year && <span>{year}</span>}
        </div>
      </Link>
      <div className="mobile-project-tags">
        {project.tags.map(tag => (
          <button type="button" key={tag} onClick={() => onTagClick(tag)}>[{tag}]</button>
        ))}
      </div>
    </article>
  );
}

function ProjectItem({ project, layoutClass, refCallback, imageErrors, onImageError, onProjectClick, onTagClick, index = 0, showOverlay = true }) {
  const hasError = imageErrors[project.id];

  return (
    <Link
      to={`/case-study/${project.id}`}
      className={`project-link ${layoutClass}`}
      aria-label={project.alt}
      state={{ fromPortfolio: true }}
      onClick={() => onProjectClick(project, layoutClass)}
    >
      <div
        className="project-item"
        ref={refCallback}
        id={`project-${project.id}`}
        data-project-id={project.id}
        style={{ '--item-delay': `${Math.min(index, 5) * 0.05}s` }}
      >
        <div className="corner-bl" />
        <div className="corner-br" />

        {hasError ? (
          <ProjectPlaceholder projectId={project.id} />
        ) : project.type === 'image' ? (
          <img
            src={project.src}
            alt={project.alt}
            loading="lazy"
            onError={() => onImageError(project.id)}
            className="project-image"
          />
        ) : (
          <video
            src={project.src}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => onImageError(project.id)}
          />
        )}

        {showOverlay && (
          <div className="project-overlay">
            <h3 className="project-alt-text">{project.alt}</h3>
            <div className="project-tags">
              {project.tags.map(tag => (
                <button
                  key={tag}
                  className="project-tag-btn"
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); onTagClick(tag); }}
                >[{tag}]</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

function ProjectsContainer({ selectedTag, withIntro = false }) {
  const [projects, setProjects] = useState([]);
  const projectRefs = useRef([]);
  const indexItemRefs = useRef({});
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [imageErrors, setImageErrors] = useState({});
  const [activeProjectId, setActiveProjectId] = useState(null);
  const { key: locationKey } = useLocation();

  useEffect(() => {
    const model = new ProjectModel();
    const presenter = new ProjectPresenter(model, {
      renderProjects: (data) => {
        setProjects(data.filter(project => CATEGORIES.some(category => category.key === project.category)));
      }
    });
    presenter.presentProjects();

    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Restore saved scroll after projects are in the DOM
  useEffect(() => {
    if (projects.length === 0) return;
    restoreScroll(locationKey);
  }, [projects, locationKey]);

  // Global index map: project.id → ref slot
  const projectIndexMap = useMemo(() => {
    const map = {};
    let idx = 0;
    CATEGORIES.forEach(cat => {
      projects.filter(p => p.category === cat.key).forEach(p => {
        map[p.id] = idx++;
      });
    });
    return map;
  }, [projects]);

  // Scroll-triggered reveal for category sections
  useEffect(() => {
    if (projects.length === 0) return;
    const sections = document.querySelectorAll('.category-section');
    const sectionObs = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            sectionObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
    );
    sections.forEach(s => sectionObs.observe(s));
    return () => sectionObs.disconnect();
  }, [projects]);

  // Project item reveal + video play/pause
  useEffect(() => {
    if (isMobile) {
      const videos = document.querySelectorAll('.mobile-project-cover video');
      const observer = new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) {
            if (!target.hasAttribute('src')) target.src = target.dataset.src;
            target.play().catch(() => {});
          } else {
            target.pause();
          }
        });
      });
      videos.forEach(video => observer.observe(video));
      return () => observer.disconnect();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            const video = entry.target.querySelector('video');
            if (video) video.play().catch(() => {});
          } else {
            const video = entry.target.querySelector('video');
            if (video) video.pause();
          }
        });
      },
      { threshold: 0.08 }
    );

    const refs = projectRefs.current;
    refs.forEach(ref => { if (ref) observer.observe(ref); });
    return () => { refs.forEach(ref => { if (ref) observer.unobserve(ref); }); };
  }, [projects, isMobile, selectedTag]);

  // Follow the cover near the top, even when two covers fit in the viewport.
  useEffect(() => {
    if (isMobile || projects.length === 0) return;

    const visibleIds = new Set();
    const allProjectsOrdered = CATEGORIES.flatMap(cat =>
      projects.filter(p => p.category === cat.key)
    );

    let observer;
    const trackCurrentProject = () => {
      observer?.disconnect();
      visibleIds.clear();
      const navHeight = document.querySelector('.top-nav')?.offsetHeight || 0;
      const top = Math.min(navHeight + 48, Math.max(0, window.innerHeight - 2));
      const bottom = Math.max(0, window.innerHeight - top - 2);
      observer = new IntersectionObserver(onIntersection, {
        rootMargin: `-${top}px 0px -${bottom}px 0px`,
      });
      document.querySelectorAll('[data-project-id]').forEach(el => observer.observe(el));
    };
    const onIntersection = (entries) => {
      entries.forEach(entry => {
        const id = entry.target.dataset.projectId;
        if (entry.isIntersecting) visibleIds.add(id);
        else visibleIds.delete(id);
      });
      const active = allProjectsOrdered.find(p => visibleIds.has(String(p.id)));
      setActiveProjectId(active ? active.id : null);
    };
    trackCurrentProject();
    window.addEventListener('resize', trackCurrentProject);
    return () => {
      window.removeEventListener('resize', trackCurrentProject);
      observer.disconnect();
    };
  }, [projects, isMobile, selectedTag]);

  // Keep active index item in view within the sticky sidebar list
  useEffect(() => {
    if (!activeProjectId) return;
    const el = indexItemRefs.current[activeProjectId];
    if (!el || !el.offsetWidth) return;
    const list = el.parentElement;
    const item = el.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const delta = item.top < bounds.top ? item.top - bounds.top : Math.max(0, item.bottom - bounds.bottom);
    if (delta) list.scrollTop += delta;
  }, [activeProjectId]);

  const navigate = useNavigate();

  const handleTagClick = (tag) => {
    navigate(`/?tag=${encodeURIComponent(tag)}`);
  };

  const handleClearFilter = () => navigate('/');

  const handleImageError = (projectId) => {
    setImageErrors(prev => ({ ...prev, [projectId]: true }));
  };

  const handleProjectClick = (project, layoutClass) => {
    saveScroll(locationKey);
    posthog.capture('project_clicked', {
      project_id: project.id,
      project_title: project.alt,
      project_category: project.category,
      project_tags: project.tags,
      layout_type: layoutClass,
      media_type: project.type,
      filtered_by_tag: selectedTag || null,
      device_type: isMobile ? 'mobile' : 'desktop',
    });
  };

  const handleIndexClick = (projectId) => {
    const el = document.getElementById(`project-${projectId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!withIntro && projects.length === 0) {
    return <div className="projects-loading">Loading_</div>;
  }

  // ── Tag filter: flat grid across all categories ────────────────────────────
  let gallery;
  if (selectedTag) {
    const filtered = projects.filter(p => p.tags.includes(selectedTag));
    const layouts = generateLayout(filtered.length, true);
    gallery = (
      <div className="projects-all-categories">
        <div className="category-filter-label">
          Filtered by <span className="filter-tag">[{selectedTag}]</span>
          <button className="filter-dismiss" onClick={handleClearFilter} aria-label="Clear filter">×</button>
        </div>
        {isMobile ? (
          <div className="projects-list">
            {filtered.map(project => (
              <ProjectListItem
                key={project.id}
                project={project}
                imageErrors={imageErrors}
                onImageError={handleImageError}
                onProjectClick={handleProjectClick}
                onTagClick={handleTagClick}
              />
            ))}
          </div>
        ) : (
          <div className="projects-container">
            {filtered.map((project, i) => (
              <ProjectItem
                key={project.id}
                project={project}
                layoutClass={layouts[i]?.class || 'project-full'}
                refCallback={el => (projectRefs.current[i] = el)}
                imageErrors={imageErrors}
                onImageError={handleImageError}
                onProjectClick={handleProjectClick}
                onTagClick={handleTagClick}
                index={i}
                showOverlay={true}
              />
            ))}
          </div>
        )}
      </div>
    );
  } else {
    gallery = (
      <div className="projects-all-categories">
        {CATEGORIES.map(cat => {
          const catProjects = projects.filter(p => p.category === cat.key);
          if (catProjects.length === 0) return null;
          const currentProject = catProjects.find(project => project.id === activeProjectId);
          const layouts = cat.key === 'client'
            ? catProjects.map(() => ({ class: 'project-full' }))
            : generateLayout(catProjects.length, false);

          return (
            <section key={cat.key} className={`category-section ${withIntro && cat.key === 'client' ? 'category-section--indexed' : ''}`}>
              {withIntro && cat.key === 'client' && !isMobile && (
                <div className="work-current-project">
                  {currentProject && (
                    <div className="work-current-copy" key={currentProject.id}>
                      <span>{currentProject.alt.split('|||')[0].split(' -- ')[0].trim()}</span>
                      <p>{currentProject.contribution}</p>
                    </div>
                  )}
                </div>
              )}
              {(!withIntro || cat.key !== 'client') && <div className="category-sidebar">
                <div className="category-sidebar-header">
                  <span className="category-name">{cat.label}</span>
                  <span className="category-count">[{String(catProjects.length).padStart(2, '0')}]</span>
                </div>
                <ol className="project-index">
                  {catProjects.map((project, i) => (
                    <li
                      key={project.id}
                      className={`project-index-item${activeProjectId === project.id ? ' is-active' : ''}`}
                      ref={el => { indexItemRefs.current[project.id] = el; }}
                      onClick={() => handleIndexClick(project.id)}
                    >
                      <span className="pi-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="pi-name">{'//'+ project.alt}</span>
                      {/* <span className="pi-tags">{'[' + project.tags.join(', ') + ']'}</span> */}
                    </li>
                  ))}
                </ol>
              </div>}

              <div className="category-content">
                {isMobile ? (
                  <div className="projects-list">
                    {catProjects.map(project => (
                      <ProjectListItem
                        key={project.id}
                        project={project}
                        imageErrors={imageErrors}
                        onImageError={handleImageError}
                        onProjectClick={handleProjectClick}
                        onTagClick={handleTagClick}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="projects-container">
                    {catProjects.map((project, i) => (
                      <ProjectItem
                        key={project.id}
                        project={project}
                        layoutClass={layouts[i]?.class || 'project-regular'}
                        refCallback={el => (projectRefs.current[projectIndexMap[project.id]] = el)}
                        imageErrors={imageErrors}
                        onImageError={handleImageError}
                        onProjectClick={handleProjectClick}
                        index={i}
                        showOverlay={false}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    );
  }
  if (!withIntro) return gallery;
  return (
    <Intro isMobile={isMobile} projects={selectedTag ? [] : projects.filter(project => project.category === 'client')}>
      <section id="selected-work" className="projects-section" aria-label="Projects">{gallery}</section>
    </Intro>
  );
}

export default ProjectsContainer;
