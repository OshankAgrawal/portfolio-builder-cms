/**
 * Universal Portfolio Content Loader
 * Reads data.json (or receives live postMessage updates from the CMS Admin)
 * and renders any of the 3 structural layout templates with active theme tokens,
 * custom overrides, and ordered/toggled layout sections.
 */
(function () {
  'use strict';

  const DEFAULT_LAYOUT = [
    { id: 'hero', label: 'Hero', enabled: true, alignment: 'left', columns: 2 },
    { id: 'about', label: 'About', enabled: true, alignment: 'left', columns: 2 },
    { id: 'skills', label: 'Skills & Education', enabled: true, alignment: 'left', columns: 2 },
    { id: 'experience', label: 'Experience', enabled: true, alignment: 'left', columns: 1 },
    { id: 'projects', label: 'Projects', enabled: true, alignment: 'left', columns: 2 },
    { id: 'achievements', label: 'Achievements', enabled: true, alignment: 'left', columns: 3 },
    { id: 'certifications', label: 'Certifications', enabled: true, alignment: 'left', columns: 2 },
    { id: 'learning', label: 'Learning & Resources', enabled: true, alignment: 'left', columns: 3 },
    { id: 'contact', label: 'Contact', enabled: true, alignment: 'left', columns: 2 },
  ];

  const ICONS = {
    github: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 22v-3c-4 1-4-2-6-2m12 5v-4a3 3 0 0 0-1-2c4-.5 7-2 7-7a6 6 0 0 0-2-4c.4-1 .3-2 0-3-2 0-3 1-4 1.5a12 12 0 0 0-6 0C8 3 7 2 5 2a5 5 0 0 0 0 3 6 6 0 0 0-2 4c0 5 3 6.5 7 7a3 3 0 0 0-1 2v2"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="3"/><path d="M7 10v7m0-10v.1m4 10v-7m0 3a3 3 0 0 1 6 0v4"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg>',
    twitter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l11.733 16h4.267l-11.733 -16z"/><path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"/></svg>',
  };

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeUrl(u) {
    if (!u) return '';
    const s = String(u).trim();
    if (/^(https?:\/\/|mailto:|tel:|\/|#|\.\/)/i.test(s)) return s;
    return '#';
  }

  function resolveAsset(path) {
    if (!path) return '';
    const p = String(path).trim();
    if (/^(https?:\/\/|data:)/i.test(p)) return p;
    if (p.startsWith('/static/')) {
      return './assets/' + p.slice('/static/'.length);
    }
    if (p.startsWith('static/')) {
      return './assets/' + p.slice('static/'.length);
    }
    return p;
  }

  function getRegistryTheme(registry, themeId) {
    if (!registry || !Array.isArray(registry.themes)) return null;
    return registry.themes.find(function (t) { return t.id === themeId; }) || registry.themes[0] || null;
  }

  function applyTheme(data, registry) {
    const themeCfg = data.theme || {};
    const themeId = themeCfg.active_theme_id || 'warm-paper';
    const meta = getRegistryTheme(registry, themeId);

    // 1. Theme stylesheet link
    let themeLink = document.getElementById('active-theme-css');
    if (!themeLink) {
      themeLink = document.createElement('link');
      themeLink.id = 'active-theme-css';
      themeLink.rel = 'stylesheet';
      document.head.appendChild(themeLink);
    }
    const targetHref = './themes/' + encodeURIComponent(themeId) + '.css';
    if (themeLink.getAttribute('href') !== targetHref) {
      themeLink.setAttribute('href', targetHref);
    }

    // 2. Google Fonts link
    if (meta && meta.google_fonts_url) {
      let fontLink = document.getElementById('theme-google-fonts');
      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = 'theme-google-fonts';
        fontLink.rel = 'stylesheet';
        document.head.appendChild(fontLink);
      }
      if (fontLink.getAttribute('href') !== meta.google_fonts_url) {
        fontLink.setAttribute('href', meta.google_fonts_url);
      }
    }

    // 3. Apply custom user overrides cleanly on :root
    const ov = themeCfg.overrides || {};
    const rootStyle = document.documentElement.style;
    const varMap = {
      primary_color: '--accent',
      background_color: '--bg',
      surface_color: '--surface',
      text_color: '--text',
      font_heading: '--font-heading',
      font_body: '--font-body',
      border_radius: '--radius-card',
    };
    Object.keys(varMap).forEach(function (k) {
      const val = (ov[k] || '').trim();
      if (val) {
        rootStyle.setProperty(varMap[k], val);
        if (k === 'border_radius') {
          rootStyle.setProperty('--radius-btn', val);
        }
      } else {
        rootStyle.removeProperty(varMap[k]);
        if (k === 'border_radius') rootStyle.removeProperty('--radius-btn');
      }
    });

    // 4. Card style mode
    const cardStyle = (ov.card_style || '').trim() || (meta && meta.card_style) || 'bordered';
    document.body.setAttribute('data-card-style', cardStyle);
    document.body.setAttribute('data-theme-id', themeId);
  }

  function socialsHtml(data) {
    const s = data.socials || {};
    const items = [];
    if (s.github) items.push('<a class="pf-social-btn" href="' + esc(safeUrl(s.github)) + '" target="_blank" rel="noopener noreferrer" aria-label="GitHub">' + ICONS.github + '</a>');
    if (s.linkedin) items.push('<a class="pf-social-btn" href="' + esc(safeUrl(s.linkedin)) + '" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">' + ICONS.linkedin + '</a>');
    if (s.twitter) items.push('<a class="pf-social-btn" href="' + esc(safeUrl(s.twitter)) + '" target="_blank" rel="noopener noreferrer" aria-label="Twitter / X">' + ICONS.twitter + '</a>');
    if (s.email) items.push('<a class="pf-social-btn" href="mailto:' + esc(s.email) + '" aria-label="Email">' + ICONS.mail + '</a>');
    return items.length ? '<div class="pf-socials">' + items.join('') + '</div>' : '';
  }

  function getOrderedSections(data) {
    const hidden = new Set(data.hidden_sections || []);
    let list = (data.layout && Array.isArray(data.layout.sections) && data.layout.sections.length)
      ? data.layout.sections.slice()
      : DEFAULT_LAYOUT.slice();

    // Ensure every default section exists if user data came from an older schema
    DEFAULT_LAYOUT.forEach(function (def) {
      if (!list.some(function (s) { return s.id === def.id; })) {
        list.push(Object.assign({}, def));
      }
    });

    return list.filter(function (s) {
      if (hidden.has(s.id)) return false;
      return s.enabled !== false;
    });
  }

  function renderProjectCard(p, isEditorialLead) {
    const id = p.slug || p.id || '';
    const img = resolveAsset(p.image);
    const stack = Array.isArray(p.tech_stack) ? p.tech_stack : [];
    const leadCls = isEditorialLead ? ' lead-card' : '';
    return (
      '<a class="pf-card project-card' + leadCls + '" href="./project.html?id=' + encodeURIComponent(id) + '">' +
        (img ? '<div class="project-thumb"><img src="' + esc(img) + '" alt="' + esc(p.title) + '" loading="lazy"></div>' : '') +
        '<div class="project-body">' +
          '<div class="pf-card-meta">' + esc(p.category || 'Project') + ' · ' + esc(p.status || 'Completed') + '</div>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<p>' + esc(p.short_description) + '</p>' +
          (stack.length ? '<div class="pf-tags">' + stack.slice(0, 5).map(function (t) { return '<span class="pf-tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
          '<span class="project-cta">View Case Study →</span>' +
        '</div>' +
      '</a>'
    );
  }

  function renderSection(secCfg, data, templateName) {
    const alignCls = secCfg.alignment === 'center' ? 'align-center' : 'align-left';
    const cols = Number(secCfg.columns) || 2;
    const colsCls = 'cols-' + (cols === 1 || cols === 3 ? cols : 2);
    const p = data.profile || {};

    switch (secCfg.id) {
      case 'hero': {
        if (templateName === 'split-sidebar') {
          // Sidebar already shows identity; hero becomes a crisp welcome intro banner
          return (
            '<section id="hero" class="pf-section hero-section ' + alignCls + '">' +
              '<div class="hero-copy">' +
                '<p class="kicker">' + esc(p.availability_badge || p.headline || 'Portfolio') + '</p>' +
                '<h1>' + esc(p.full_name || p.brand_name || 'Your Name') + '</h1>' +
                '<p class="hero-tagline">' + esc(p.tagline || '') + '</p>' +
                '<div class="pf-actions">' +
                  '<a class="pf-btn primary" href="#projects">View projects →</a>' +
                  '<a class="pf-btn" href="#contact">Get in touch</a>' +
                '</div>' +
              '</div>' +
              renderFacts(p) +
            '</section>'
          );
        }
        return (
          '<section id="hero" class="pf-section hero-section ' + alignCls + '">' +
            '<div class="hero-layout">' +
              '<div class="hero-copy">' +
                '<p class="kicker">' + esc(p.availability_badge || p.headline || 'Portfolio') + '</p>' +
                '<h1>' + esc(p.full_name || p.brand_name || 'Your Name') + '<span style="color:var(--accent)">.</span></h1>' +
                '<p class="hero-tagline">' + esc(p.tagline || '') + '</p>' +
                '<div class="pf-actions">' +
                  '<a class="pf-btn primary" href="#projects">View projects →</a>' +
                  '<a class="pf-btn" href="#contact">Get in touch</a>' +
                  (p.resume_url ? '<a class="pf-btn" href="' + esc(safeUrl(p.resume_url)) + '" target="_blank" rel="noopener noreferrer">Resume ↗</a>' : '') +
                '</div>' +
                socialsHtml(data) +
              '</div>' +
              (p.portrait_image ? '<figure class="hero-portrait"><img src="' + esc(resolveAsset(p.portrait_image)) + '" alt="' + esc(p.portrait_alt || p.full_name) + '"></figure>' : '') +
            '</div>' +
            renderFacts(p) +
          '</section>'
        );
      }

      case 'about': {
        const ab = data.about || {};
        const blocks = Array.isArray(ab.blocks) ? ab.blocks : [];
        return (
          '<section id="about" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">' + esc(ab.kicker || 'Background') + '</p>' +
              '<h2>' + esc(ab.heading || 'About me') + '</h2>' +
              (ab.subtitle ? '<p class="section-sub">' + esc(ab.subtitle) + '</p>' : '') +
            '</div></div>' +
            '<div class="pf-grid ' + colsCls + '">' +
              blocks.map(function (b) {
                return '<article class="pf-card"><h3>' + esc(b.heading) + '</h3><p>' + esc(b.body) + '</p></article>';
              }).join('') +
            '</div>' +
          '</section>'
        );
      }

      case 'skills': {
        const skills = Array.isArray(data.skills) ? data.skills : [];
        const edu = Array.isArray(data.education) ? data.education : [];
        return (
          '<section id="skills" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">Capabilities &amp; Academics</p>' +
              '<h2>Skills &amp; Education</h2>' +
            '</div></div>' +
            '<div class="pf-grid ' + colsCls + '">' +
              skills.map(function (sk) {
                return '<article class="pf-card"><div class="pf-card-meta">Skill Group</div><h3>' + esc(sk.category) + '</h3><p>' + esc(sk.items) + '</p></article>';
              }).join('') +
              edu.map(function (ed) {
                const lines = Array.isArray(ed.details) ? ed.details : [];
                return '<article class="pf-card"><div class="pf-card-meta">Education</div><h3>' + esc(ed.degree) + '</h3><p>' + lines.map(esc).join('<br>') + '</p></article>';
              }).join('') +
            '</div>' +
          '</section>'
        );
      }

      case 'experience': {
        const exp = Array.isArray(data.experience) ? data.experience : [];
        return (
          '<section id="experience" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">Career</p>' +
              '<h2>Experience</h2>' +
            '</div></div>' +
            '<div class="pf-timeline">' +
              exp.map(function (item) {
                return (
                  '<article class="timeline-item">' +
                    '<h3>' + esc(item.role) + '</h3>' +
                    '<div class="pf-card-meta">' + esc(item.period) + '</div>' +
                    '<p>' + esc(item.description) + '</p>' +
                  '</article>'
                );
              }).join('') +
            '</div>' +
          '</section>'
        );
      }

      case 'projects': {
        const projs = (Array.isArray(data.projects) ? data.projects : []).filter(function (pr) { return !pr.review; });
        const list = projs.length ? projs : (Array.isArray(data.projects) ? data.projects : []);
        return (
          '<section id="projects" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">Selected Work</p>' +
              '<h2>Projects</h2>' +
              '<p class="section-sub">' + esc(list.length) + ' project' + (list.length === 1 ? '' : 's') + ' built and documented.</p>' +
            '</div></div>' +
            '<div class="pf-grid ' + colsCls + ' projects-grid">' +
              list.map(function (pr, idx) {
                return renderProjectCard(pr, templateName === 'editorial-grid' && idx === 0 && list.length > 1);
              }).join('') +
            '</div>' +
          '</section>'
        );
      }

      case 'achievements': {
        const ach = Array.isArray(data.achievements) ? data.achievements : [];
        const cp = Array.isArray(data.coding_profiles) ? data.coding_profiles : [];
        return (
          '<section id="achievements" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">Milestones</p>' +
              '<h2>Achievements</h2>' +
            '</div></div>' +
            '<div class="pf-grid ' + colsCls + '">' +
              ach.map(function (a) {
                const links = Array.isArray(a.links) ? a.links : [];
                return (
                  '<article class="pf-card">' +
                    '<h3>' + esc(a.title) + '</h3>' +
                    '<p>' + esc(a.description) + '</p>' +
                    (links.length ? '<div class="pf-links-row">' + links.map(function (l) {
                      return '<a class="pf-link" href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
                    }).join('') + '</div>' : '') +
                  '</article>'
                );
              }).join('') +
            '</div>' +
            (cp.length ? '<div class="coding-strip"><span class="label">Coding profiles</span>' + cp.map(function (c) {
              return '<a class="pf-link" href="' + esc(safeUrl(c.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(c.platform) + ' (' + esc(c.handle) + ') ↗</a>';
            }).join('') + '</div>' : '') +
          '</section>'
        );
      }

      case 'certifications': {
        const certs = Array.isArray(data.certifications) ? data.certifications : [];
        return (
          '<section id="certifications" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">Credentials</p>' +
              '<h2>Certifications</h2>' +
            '</div></div>' +
            '<div class="pf-grid ' + colsCls + '">' +
              certs.map(function (c) {
                return (
                  '<article class="pf-card">' +
                    '<h3>' + esc(c.title) + '</h3>' +
                    '<div class="pf-card-meta">' + esc(c.issuer) + '</div>' +
                    (c.url ? '<a class="pf-link" href="' + esc(safeUrl(c.url)) + '" target="_blank" rel="noopener noreferrer">View credential ↗</a>' : '') +
                  '</article>'
                );
              }).join('') +
            '</div>' +
            (data.currently_exploring ? '<p class="exploring-note"><strong>Currently exploring:</strong> ' + esc(data.currently_exploring) + '</p>' : '') +
          '</section>'
        );
      }

      case 'learning': {
        const res = Array.isArray(data.learning_resources) ? data.learning_resources : [];
        if (!res.length) return '';
        return (
          '<section id="learning" class="pf-section ' + alignCls + '">' +
            '<div class="section-head"><div>' +
              '<p class="kicker">Open Resources</p>' +
              '<h2>Learning &amp; Notes</h2>' +
            '</div></div>' +
            '<div class="pf-grid ' + colsCls + '">' +
              res.map(function (r) {
                return (
                  '<article class="pf-card">' +
                    '<div class="pf-card-meta">' + esc(r.kind || 'Resource') + '</div>' +
                    '<h3>' + esc(r.title) + '</h3>' +
                    '<p>' + esc(r.description) + '</p>' +
                    (r.url ? '<div class="pf-links-row"><a class="pf-link" href="' + esc(safeUrl(r.url)) + '" target="_blank" rel="noopener noreferrer">Open ↗</a></div>' : '') +
                  '</article>'
                );
              }).join('') +
            '</div>' +
          '</section>'
        );
      }

      case 'contact': {
        const ct = data.contact || {};
        const s = data.socials || {};
        const channels = [];
        if (s.email) channels.push('<a class="pf-card contact-channel" href="mailto:' + esc(s.email) + '"><span><strong>Email</strong><br><span class="muted">' + esc(s.email) + '</span></span><span>↗</span></a>');
        if (s.linkedin) channels.push('<a class="pf-card contact-channel" href="' + esc(safeUrl(s.linkedin)) + '" target="_blank" rel="noopener noreferrer"><span><strong>LinkedIn</strong><br><span class="muted">Connect professionally</span></span><span>↗</span></a>');
        if (s.github) channels.push('<a class="pf-card contact-channel" href="' + esc(safeUrl(s.github)) + '" target="_blank" rel="noopener noreferrer"><span><strong>GitHub</strong><br><span class="muted">Browse source code</span></span><span>↗</span></a>');
        return (
          '<section id="contact" class="pf-section ' + alignCls + '">' +
            '<div class="contact-grid">' +
              '<div class="contact-intro">' +
                '<p class="kicker">' + esc(ct.kicker || 'Get in Touch') + '</p>' +
                '<h2>' + esc(ct.heading || 'Contact Me') + '</h2>' +
                '<p class="section-sub">' + esc(ct.description || '') + '</p>' +
              '</div>' +
              '<div class="contact-card-list">' + channels.join('') + '</div>' +
            '</div>' +
          '</section>'
        );
      }

      default:
        return '';
    }
  }

  function renderFacts(p) {
    const facts = Array.isArray(p.facts) ? p.facts : [];
    if (!facts.length) return '';
    return (
      '<dl class="pf-facts">' +
        facts.map(function (f) {
          return '<div><dt>' + esc(f.label) + '</dt><dd>' + esc(f.value) + '</dd></div>';
        }).join('') +
      '</dl>'
    );
  }

  function renderCustomSections(data) {
    const custom = Array.isArray(data.custom_sections) ? data.custom_sections : [];
    return custom.map(function (sec) {
      const items = Array.isArray(sec.items) ? sec.items : [];
      return (
        '<section id="' + esc(sec.id) + '" class="pf-section">' +
          '<div class="section-head"><div>' +
            (sec.kicker ? '<p class="kicker">' + esc(sec.kicker) + '</p>' : '') +
            '<h2>' + esc(sec.heading) + '</h2>' +
            (sec.subtitle ? '<p class="section-sub">' + esc(sec.subtitle) + '</p>' : '') +
          '</div></div>' +
          '<div class="pf-grid cols-3">' +
            items.map(function (it) {
              return (
                '<article class="pf-card">' +
                  (it.meta ? '<div class="pf-card-meta">' + esc(it.meta) + '</div>' : '') +
                  '<h3>' + esc(it.title) + '</h3>' +
                  '<p>' + esc(it.description) + '</p>' +
                  (it.link_url ? '<div class="pf-links-row"><a class="pf-link" href="' + esc(safeUrl(it.link_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(it.link_label || 'Open link') + ' ↗</a></div>' : '') +
                '</article>'
              );
            }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');
  }

  function renderPortfolio(data, registry) {
    const templateName = document.body.getAttribute('data-layout-template') || 'single-page-sticky';
    applyTheme(data, registry);

    const p = data.profile || {};
    document.title = (p.full_name || p.brand_name || 'Portfolio') + (p.headline ? ' · ' + p.headline : '');

    // Populate brand & identity elements
    document.querySelectorAll('[data-bind="brand_name"]').forEach(function (el) {
      el.textContent = p.brand_name || p.full_name || 'Portfolio';
    });
    document.querySelectorAll('[data-bind="full_name"]').forEach(function (el) {
      el.textContent = p.full_name || 'Your Name';
    });
    document.querySelectorAll('[data-bind="headline"]').forEach(function (el) {
      el.textContent = p.headline || '';
    });
    document.querySelectorAll('[data-bind="location"]').forEach(function (el) {
      el.textContent = p.location || '';
    });
    document.querySelectorAll('[data-bind="tagline"]').forEach(function (el) {
      el.textContent = p.tagline || '';
    });
    document.querySelectorAll('[data-bind="copyright"]').forEach(function (el) {
      el.textContent = (data.footer && data.footer.copyright) || ('© ' + new Date().getFullYear() + ' ' + (p.full_name || ''));
    });

    const portraitSlot = document.getElementById('sidebar-portrait');
    if (portraitSlot && p.portrait_image) {
      portraitSlot.innerHTML = '<img src="' + esc(resolveAsset(p.portrait_image)) + '" alt="' + esc(p.portrait_alt || p.full_name) + '">';
    }

    document.querySelectorAll('[data-slot="socials"]').forEach(function (el) {
      el.innerHTML = socialsHtml(data);
    });

    const ordered = getOrderedSections(data);

    // Nav links
    const navLinks = ordered.map(function (s) {
      const label = s.label || (s.id.charAt(0).toUpperCase() + s.id.slice(1));
      return '<a href="#' + esc(s.id) + '">' + esc(label) + '</a>';
    });
    (data.custom_sections || []).forEach(function (cs) {
      navLinks.push('<a href="#' + esc(cs.id) + '">' + esc(cs.nav_label || cs.heading) + '</a>');
    });
    document.querySelectorAll('[data-slot="nav"]').forEach(function (el) {
      el.innerHTML = navLinks.join('');
    });

    // Main sections
    const mainEl = document.getElementById('pf-sections');
    if (mainEl) {
      const html = ordered.map(function (s) { return renderSection(s, data, templateName); }).join('') + renderCustomSections(data);
      mainEl.innerHTML = html;
    }

    // Mobile menu toggle
    const menuBtn = document.getElementById('menu-toggle');
    const navEl = document.getElementById('pf-nav');
    if (menuBtn && navEl && !menuBtn.dataset.bound) {
      menuBtn.dataset.bound = '1';
      menuBtn.addEventListener('click', function () {
        const open = navEl.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      navEl.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
          navEl.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  function renderProjectDetail(data, registry) {
    applyTheme(data, registry);
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get('id') || '';
    const projects = Array.isArray(data.projects) ? data.projects : [];
    const proj = projects.find(function (pr) { return pr.slug === targetId || pr.id === targetId; }) || projects[0];
    const p = data.profile || {};

    document.querySelectorAll('[data-bind="brand_name"]').forEach(function (el) {
      el.textContent = p.brand_name || p.full_name || 'Portfolio';
    });
    document.querySelectorAll('[data-bind="copyright"]').forEach(function (el) {
      el.textContent = (data.footer && data.footer.copyright) || '';
    });
    document.querySelectorAll('[data-slot="socials"]').forEach(function (el) {
      el.innerHTML = socialsHtml(data);
    });

    const container = document.getElementById('pf-project-detail');
    if (!container) return;
    if (!proj) {
      container.innerHTML = '<div class="detail-hero"><h1>Project not found</h1><p class="hero-tagline">Return to the portfolio homepage to browse available projects.</p><div class="pf-actions"><a class="pf-btn primary" href="./index.html">← Back to Portfolio</a></div></div>';
      return;
    }

    document.title = proj.title + ' · ' + (p.full_name || 'Portfolio');
    const img = resolveAsset(proj.image);
    const stack = Array.isArray(proj.tech_stack) ? proj.tech_stack : [];
    const flow = Array.isArray(proj.workflow) ? proj.workflow : [];

    container.innerHTML =
      '<div class="detail-hero">' +
        '<a class="pf-link" href="./index.html#projects" style="margin-bottom:1.25rem">← Back to all projects</a>' +
        '<p class="kicker">' + esc(proj.category || 'Case Study') + ' · ' + esc(proj.status || 'Completed') + '</p>' +
        '<h1>' + esc(proj.title) + '</h1>' +
        '<p class="hero-tagline">' + esc(proj.short_description) + '</p>' +
        (stack.length ? '<div class="pf-tags" style="margin-top:1.1rem">' + stack.map(function (t) { return '<span class="pf-tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="pf-actions">' +
          (proj.live_url ? '<a class="pf-btn primary" href="' + esc(safeUrl(proj.live_url)) + '" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>' : '') +
          (proj.github_url ? '<a class="pf-btn" href="' + esc(safeUrl(proj.github_url)) + '" target="_blank" rel="noopener noreferrer">Source Code ↗</a>' : '') +
        '</div>' +
        (img ? '<figure class="detail-image"><img src="' + esc(img) + '" alt="' + esc(proj.title) + '"></figure>' : '') +
      '</div>' +
      (proj.problem ? '<section class="detail-section"><h2>Problem</h2><p>' + esc(proj.problem) + '</p></section>' : '') +
      (proj.contribution ? '<section class="detail-section"><h2>My Contribution</h2><p>' + esc(proj.contribution) + '</p></section>' : '') +
      (flow.length ? '<section class="detail-section"><h2>Workflow</h2><div class="workflow-row">' + flow.map(function (s, i) { return '<span class="workflow-step">' + (i + 1) + '. ' + esc(s) + '</span>'; }).join('') + '</div></section>' : '') +
      (proj.results ? '<section class="detail-section"><h2>Results &amp; Outcomes</h2><p>' + esc(proj.results) + '</p></section>' : '') +
      (proj.next_steps ? '<section class="detail-section"><h2>Next Steps</h2><p>' + esc(proj.next_steps) + '</p></section>' : '');
  }

  let cachedRegistry = null;

  function boot() {
    const isDetail = document.body.getAttribute('data-page') === 'project';
    const renderFn = isDetail ? renderProjectDetail : renderPortfolio;

    Promise.all([
      fetch('./data.json', { cache: 'no-store' }).then(function (r) { return r.json(); }),
      fetch('./themes/registry.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    ])
      .then(function (results) {
        const data = results[0];
        cachedRegistry = results[1];
        renderFn(data, cachedRegistry);
      })
      .catch(function (err) {
        console.error('Failed to load portfolio data:', err);
      });

    // Live instant updates from the CMS Admin iframe host
    window.addEventListener('message', function (ev) {
      if (ev.data && ev.data.type === 'PORTFOLIO_LIVE_UPDATE' && ev.data.payload) {
        renderFn(ev.data.payload, ev.data.registry || cachedRegistry);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
