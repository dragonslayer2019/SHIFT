if (window.HTMLDialogElement && !customElements.get('shift-finder')) {
  customElements.define('shift-finder', class extends HTMLElement {
    connectedCallback() {
      const dialog = this.querySelector('dialog');
      if (!dialog?.showModal || !this.hidden) return;
      const pages = [...dialog.querySelectorAll('[data-page]')];
      const findPin = (handle) => document.querySelector(
        `shift-layered-products .shift-desk-pin[data-handle="${CSS.escape(handle)}"]:not([hidden])`
      );
      const show = (key) => {
        const next = pages.find((page) => page.dataset.page === key);
        if (!next) return;
        pages.forEach((page) => { page.hidden = page !== next; });
        const preview = next.querySelector('[data-preview]');
        if (preview) preview.hidden = !findPin(key);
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
        if (target?.dataset.preview) {
          const pin = findPin(target.dataset.preview);
          if (!pin) return;
          dialog.close();
          pin.dispatchEvent(new CustomEvent('shift:preview', { bubbles: true }));
          pin.focus({ preventScroll: true });
          pin.closest('.shift-layered__layout').scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            block: 'center',
          });
        }
      });
      this.hidden = false;
    }
  });
}
