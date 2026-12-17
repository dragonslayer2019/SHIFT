if (!customElements.get('shift-room')) {
  customElements.define('shift-room', class extends HTMLElement {
    connectedCallback() {
      if (this.events) return;
      this.events = new AbortController();
      const options = { signal: this.events.signal };
      const lamp = this.querySelector('.room-switch');
      const breeze = this.querySelector('.room-wind');
      const dialog = this.querySelector('dialog');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const setLamp = (on) => {
        this.dataset.lit = String(on);
        lamp.setAttribute('aria-pressed', String(on));
        lamp.title = on ? 'Switch the lamp off' : 'Switch the lamp on';
      };
      const setAir = (on) => {
        this.classList.toggle('is-breezy', on);
        breeze.setAttribute('aria-pressed', String(on));
      };
      setAir(!reduced.matches);
      reduced.addEventListener('change', () => setAir(!reduced.matches), options);
      this.querySelectorAll('button[hidden], .room-tools').forEach((node) => { node.hidden = false; });
      this.addEventListener('click', (event) => {
        const control = event.target.closest('button');
        if (!control) return;
        if (control === lamp) setLamp(this.dataset.lit !== 'true');
        if (control === breeze) setAir(!this.classList.contains('is-breezy'));
        if (control.dataset.hour) {
          this.dataset.time = control.dataset.hour;
          this.querySelectorAll('[data-hour]').forEach((button) => {
            button.setAttribute('aria-pressed', String(control === button));
          });
        }
        if (control.dataset.story) {
          this.querySelectorAll('[data-note]').forEach((note) => {
            note.hidden = note.dataset.note !== control.dataset.story;
          });
          dialog.showModal();
        }
      }, options);
    }

    disconnectedCallback() {
      this.events?.abort();
      this.events = null;
    }
  });
}
