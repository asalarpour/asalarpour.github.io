(() => {
  const root = document.documentElement;
  const themeButton = document.querySelector('[data-theme-toggle]');
  const navButton = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-site-nav]');
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  const readTheme = () => {
    try {
      const saved = localStorage.getItem('site-theme');
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch (_) {
      return null;
    }
  };

  const saveTheme = (theme) => {
    try {
      localStorage.setItem('site-theme', theme);
    } catch (_) {
      // The site still works when storage is unavailable.
    }
  };

  const resolvedTheme = () => readTheme() || (media && media.matches ? 'dark' : 'light');

  const applyTheme = (theme, persist = false) => {
    root.dataset.theme = theme;
    if (persist) saveTheme(theme);
    if (themeButton) {
      const isDark = theme === 'dark';
      themeButton.setAttribute('aria-label', isDark ? 'Use light theme' : 'Use dark theme');
      themeButton.setAttribute('title', isDark ? 'Use light theme' : 'Use dark theme');
      themeButton.dataset.currentTheme = theme;
    }
  };

  applyTheme(resolvedTheme());

  themeButton?.addEventListener('click', () => {
    applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
  });

  media?.addEventListener?.('change', (event) => {
    if (!readTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });

  const closeNav = () => {
    if (!nav || !navButton) return;
    nav.dataset.open = 'false';
    navButton.setAttribute('aria-expanded', 'false');
    navButton.setAttribute('aria-label', 'Open menu');
  };

  navButton?.addEventListener('click', () => {
    if (!nav) return;
    const open = nav.dataset.open !== 'true';
    nav.dataset.open = String(open);
    navButton.setAttribute('aria-expanded', String(open));
    navButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeNav();
  });

  document.addEventListener('click', (event) => {
    if (!nav || !navButton || nav.dataset.open !== 'true') return;
    if (!nav.contains(event.target) && !navButton.contains(event.target)) closeNav();
  });

  const year = document.querySelector('[data-current-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();

// Both publication lists share one dialog. Without JS the links open the files.
(() => {
  const dialog = document.querySelector('[data-publication-dialog]');
  if (!dialog?.showModal) return;
  const title = dialog.querySelector('h2');
  const figure = dialog.querySelector('[data-figure-panel]');
  const citation = dialog.querySelector('[data-citation-panel]');
  const status = citation.querySelector('[role="status"]');
  const code = citation.querySelector('pre');
  const download = citation.querySelector('[data-download]');
  const preview = figure.querySelector('.figure-preview');
  const zoom = figure.querySelector('[data-zoom]');

  function setZoom(active) {
    preview.classList.toggle('zoomed', active);
    zoom.setAttribute('aria-pressed', String(active));
    zoom.textContent = active ? 'Zoom out' : 'Zoom in';
    preview.scrollLeft = 0;
    preview.scrollTop = 0;
  }

  const toggleZoom = () => setZoom(!preview.classList.contains('zoomed'));
  zoom.addEventListener('click', toggleZoom);
  preview.addEventListener('click', toggleZoom);
  preview.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') toggleZoom();
  });

  document.querySelectorAll('[data-figure], [data-bibtex]').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const article = link.closest('[data-publication]');
      const isFigure = link.hasAttribute('data-figure');
      title.textContent = article.querySelector('h3').textContent;
      figure.hidden = !isFigure;
      citation.hidden = isFigure;
      if (isFigure) {
        const image = new Image();
        image.alt = link.querySelector('img').alt;
        image.src = link.href;
        preview.replaceChildren(image);
        setZoom(false);
        const caption = figure.querySelector('.figure-caption');
        const { credit, source } = link.dataset;
        caption.replaceChildren();
        if (source && credit) {
          const sourceLink = document.createElement('a');
          sourceLink.href = source;
          sourceLink.target = '_blank';
          sourceLink.rel = 'noopener noreferrer';
          sourceLink.textContent = credit;
          caption.append(sourceLink, ' · ');
        } else if (credit) {
          caption.append(credit, ' · ');
        }
        caption.append(image.alt);
        figure.querySelector('[data-original]').href = link.href;
      } else {
        status.textContent = '';
        code.textContent = article.querySelector('template.citation').content.textContent;
        download.download = link.href.split('/').pop();
        // Local previews cannot reliably download a file:// link in Chromium.
        download.href = location.protocol === 'file:'
          ? 'data:text/plain;charset=utf-8,' + encodeURIComponent(code.textContent + '\n')
          : link.href;
      }
      dialog.showModal();
      dialog.scrollTop = 0;
      code.scrollTop = 0;
    });
  });

  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });

  citation.querySelector('[data-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Text selected. Use your device’s Copy command.';
    }
  });
})();
