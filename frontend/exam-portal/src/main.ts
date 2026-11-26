import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));

// GalaxyExam role label normalizer
if (typeof document !== 'undefined') {
  const formatRoleLabel = (raw: string | null | undefined): string | null => {
    const cleaned = (raw || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (cleaned === 'ADMIN' || cleaned === 'SYSTEM ADMIN' || cleaned === 'SYSTEM_ADMIN') {
      return 'System Admin';
    }
    if (cleaned === 'INSTRUCTOR') {
      return 'Instructor';
    }
    if (cleaned === 'STUDENT') {
      return 'Student';
    }
    return null;
  };

  const normalizeRolesInRoot = (root: ParentNode): void => {
    const elements = root.querySelectorAll('*');
    elements.forEach((el) => {
      if (el.shadowRoot) {
        normalizeRolesInRoot(el.shadowRoot);
      }
      if (el.children.length === 0) {
        const next = formatRoleLabel(el.textContent);
        if (next && el.textContent !== next) {
          el.textContent = next;
        }
      }
    });
  };

  const runNormalize = (): void => {
    if (document.body) {
      normalizeRolesInRoot(document.body);
    }
  };

  setInterval(runNormalize, 300);
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', runNormalize);
  } else {
    runNormalize();
  }
}
// GalaxyExam "Galaxy" and "Exam" highlight helper
if (typeof document !== 'undefined') {
  const collectBrandElements = (root: ParentNode, out: Element[]): void => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let current: Node | null = walker.currentNode;
    while (current) {
      if (current instanceof Element) {
        out.push(current);
        if (current.shadowRoot) {
          collectBrandElements(current.shadowRoot, out);
        }
      }
      current = walker.nextNode();
    }
  };

  const wrapBrandWords = (el: Element): void => {
    if (
      el.closest('.portal-galaxy-word, .portal-exam-word') ||
      el.querySelector('.portal-galaxy-word, .portal-exam-word')
    ) {
      return;
    }
    if (el.children.length > 0) return;

    const text = el.textContent || '';
    if (!/\b(galaxy|exam)\b/i.test(text)) return;

    const parts = text.split(/(\b(?:galaxy|exam)\b)/gi);
    el.textContent = '';

    for (const part of parts) {
      if (!part) continue;
      const lower = part.toLowerCase();
      if (lower === 'galaxy') {
        const span = document.createElement('span');
        span.className = 'portal-galaxy-word';
        span.textContent = part;
        el.appendChild(span);
      } else if (lower === 'exam') {
        const span = document.createElement('span');
        span.className = 'portal-exam-word';
        span.textContent = part;
        el.appendChild(span);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    }
  };

  const highlightBrandWords = (): void => {
    const allEls: Element[] = [];
    const rootNode = document.body || document.documentElement;
    if (rootNode) {
      collectBrandElements(rootNode, allEls);
      allEls.forEach(wrapBrandWords);
    }
  };

  window.addEventListener('DOMContentLoaded', highlightBrandWords);
  window.setInterval(highlightBrandWords, 400);
}
// GalaxyExam "Exam" highlight restricted strictly to the front/home page title
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const isHomePage = (): boolean => {
    const path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    return path === '/' || path === '/home';
  };

  const clearExamTitleHighlights = (): void => {
    document.querySelectorAll('.exam-title-word').forEach((span) => {
      const parent = span.parentElement;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(span.textContent || ''), span);
      parent.normalize();
    });
  };

  const highlightExamTitleOnHome = (): void => {
    if (!isHomePage()) {
      clearExamTitleHighlights();
      return;
    }

    const selectors = 'h1, h2, h3, .page-title, .section-title, .card-title, .exam-title';
    const candidates = document.querySelectorAll(selectors);

    candidates.forEach((el) => {
      if (el.querySelector('.exam-title-word') || el.children.length > 0) return;

      const text = (el.textContent || '').trim();
      if (!/\bexam\b/i.test(text) || !/\b(galaxy|exam\s+title|portal)\b/i.test(text)) return;

      const parts = text.split(/(\bexam\b)/i);
      el.textContent = '';

      for (const part of parts) {
        if (!part) continue;
        if (part.toLowerCase() === 'exam') {
          const span = document.createElement('span');
          span.className = 'exam-title-word';
          span.textContent = part;
          el.appendChild(span);
        } else {
          el.appendChild(document.createTextNode(part));
        }
      }
    });
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', highlightExamTitleOnHome);
  } else {
    highlightExamTitleOnHome();
  }
  window.addEventListener('popstate', highlightExamTitleOnHome);
  window.setInterval(highlightExamTitleOnHome, 500);
}
