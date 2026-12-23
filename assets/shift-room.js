if (!customElements.get('shift-room')) {
  customElements.define('shift-room', class extends HTMLElement {
    connectedCallback() {
      const tools = this.querySelector('.room-tools');
      tools.hidden = false;
      tools.onclick = (event) => {
        const selected = event.target.closest('[data-hour]');
        if (!selected) return;
        this.dataset.time = selected.dataset.hour;
        tools.querySelectorAll('[data-hour]').forEach((button) => {
          button.setAttribute('aria-pressed', String(button === selected));
        });
      };
    }
  });
}
