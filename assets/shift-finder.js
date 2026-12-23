if (window.HTMLDialogElement && !customElements.get('shift-finder')) {
  customElements.define('shift-finder', class extends HTMLElement {
    connectedCallback() {
      const dialog = this.querySelector('dialog');
      if (!dialog?.showModal || !this.hidden) return;
      const pages = [...dialog.querySelectorAll('[data-page]')];
      const scenes = (room) => [...document.querySelectorAll('shift-studio:not([hidden]) shift-layered-products')]
        .filter((panel) => panel.dataset.room === room && panel.querySelector('.shift-desk-pin:enabled'));
      const show = (key) => {
        if (key === 'desk' || key === 'living') {
          const panels = scenes(key);
          const list = dialog.querySelector('[data-page="' + key + '"] [data-scenes]');
          list.replaceChildren();
          for (const panel of panels) {
            const { block, label, mood, thumb, index } = panel.dataset;
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.styleChoice = index;
            button.dataset.block = block;
            const image = new Image(240, 160);
            image.alt = '';
            image.src = thumb;
            const title = document.createElement('span');
            title.textContent = mood || label;
            if (mood) {
              const name = document.createElement('small');
              name.textContent = label;
              title.append(name);
            }
            const arrow = document.createElement('span');
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '→';
            button.append(image, title, arrow);
            list.append(button);
          }
          if (!panels.length) key += '-fallback';
        }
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
          const panels = scenes(room);
          const desk = target.hasAttribute('data-skip') ? panels[0]
            : panels.find((panel) => panel.dataset.block === target.dataset.block);
          const surface = desk?.querySelector('[data-arrange][aria-pressed=true]');
          if (!surface) {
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
