export function mountToolStack(stack: HTMLElement) {
  const viewport = stack.querySelector<HTMLElement>('[data-stack-viewport]');
  const controls = stack.querySelector<HTMLElement>('[data-stack-controls]');
  const status = stack.querySelector<HTMLElement>('[data-stack-status]');
  const pages = [...stack.querySelectorAll<HTMLElement>('[data-stack-page]')];
  const previous = controls?.querySelector<HTMLButtonElement>(
    '[data-stack-direction="-1"]',
  );
  const next = controls?.querySelector<HTMLButtonElement>(
    '[data-stack-direction="1"]',
  );
  if (
    !viewport ||
    !controls ||
    !status ||
    !previous ||
    !next ||
    pages.length < 2
  )
    return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lastPage = pages.length - 1;
  let current = -1;
  let settleTimer: number | undefined;

  function updatePage(index: number) {
    if (!previous || !next || !status || current === index) return;

    current = index;
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === lastPage));
    pages.forEach((page, number) =>
      page.setAttribute('aria-hidden', String(number !== index)),
    );
    status.textContent = `Страница ${index + 1} из ${pages.length}`;
  }

  function goTo(index: number) {
    if (!viewport || index < 0 || index > lastPage || index === current) return;

    viewport.scrollTo({
      left: index * viewport.clientWidth,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  previous.addEventListener('click', () => goTo(current - 1));
  next.addEventListener('click', () => goTo(current + 1));
  stack.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    goTo(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  viewport.addEventListener(
    'scroll',
    () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        updatePage(
          Math.min(
            lastPage,
            Math.max(0, Math.round(viewport.scrollLeft / viewport.clientWidth)),
          ),
        );
      }, 100);
    },
    { passive: true },
  );

  updatePage(0);
  controls.hidden = false;
}
