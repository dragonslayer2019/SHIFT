if (window.HTMLDialogElement && !customElements.get('shift-finder')) {
  customElements.define('shift-finder', class extends HTMLElement {
    connectedCallback() {
      const dialog = this.querySelector('dialog');
      if (!dialog?.showModal || !this.hidden) return;
      const pages = [...dialog.querySelectorAll('[data-page]')];
      const show = (key) => {
        const next = pages.find((page) => page.dataset.page === key);
        if (!next) return;
        pages.forEach((page) => { page.hidden = page !== next; });
        dialog.scrollTop = 0;
        next.querySelector('h2').focus({ preventScroll: true });
      };
      this.querySelector('[data-open]').addEventListener('click', () => {
        dialog.showModal();
        show('start');
      });
      dialog.addEventListener('click', (event) => {
        const target = event.target.closest('button');
        if (target?.hasAttribute('data-close')) dialog.close();
        if (target?.dataset.to) show(target.dataset.to);
        if (target?.hasAttribute('data-style-choice')) {
          const room = target.closest('[data-page]').dataset.page;
          const index = target.hasAttribute('data-skip') ? '' : '[data-index="' + target.dataset.styleChoice + '"]';
          const desk = document.querySelector('shift-layered-products[data-room="' + room + '"]' + index);
          const surface = desk?.querySelector('[data-arrange][aria-pressed=true]');
          if (!surface || !desk.querySelector('.shift-desk-pin:enabled')) {
            show(room + '-fallback');
            return;
          }
          dialog.close();
          desk.closest('shift-studio').activate(desk);
          desk.dispatchEvent(new CustomEvent('shift:preview'));
          surface.focus({ preventScroll: true });
          desk.closest('shift-studio').scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            block: 'start',
          });
        }
      });
      this.hidden = false;
    }
  });
}
