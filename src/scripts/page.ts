const notice = document.querySelector<HTMLElement>('[data-action-notice]');
let noticeTimeout: number | undefined;

document.addEventListener('click', (event) => {
  if (
    !(event.target instanceof Element) ||
    !event.target.closest('[data-unavailable]') ||
    !notice
  )
    return;

  event.preventDefault();
  notice.textContent = 'Ссылка пока не добавлена';
  notice.dataset.visible = '';
  window.clearTimeout(noticeTimeout);
  noticeTimeout = window.setTimeout(() => {
    delete notice.dataset.visible;
    notice.textContent = '';
  }, 2400);
});

document.querySelectorAll('[data-current-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;

        entry.target.setAttribute('data-revealed', '');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0, rootMargin: '0px 0px -6% 0px' },
  );

  document
    .querySelectorAll('[data-reveal]')
    .forEach((element) => observer.observe(element));
}
