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
      });
      this.hidden = false;
    }
  });
}
