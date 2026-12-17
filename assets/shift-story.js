if (!customElements.get('shift-story')) {
  customElements.define('shift-story', class extends HTMLElement {
    connectedCallback() {
      this.pages = [...this.querySelectorAll('.shift-story__page')];
      const screen = this.querySelector('.shift-story__screen');
      if (!this.pages.length || !screen) return;
      this.frames = this.pages.map((page) => {
        const frame = page.querySelector('.shift-story__frame');
        const picture = frame.querySelector('img');
        const description = document.createElement('span');
        description.className = 'visually-hidden';
        description.textContent = picture.alt;
        frame.replaceWith(description);
        screen.append(frame);
        return frame;
      });
      this.classList.add('is-ready');
      const events = new AbortController();
      this.events = events;
      const update = () => {
        this.frame = null;
        const top = parseFloat(getComputedStyle(this.pages[0]).scrollMarginTop) || 0;
        const mid = top + (window.innerHeight - top) / 2;
        const active = this.pages.findIndex((page) => page.getBoundingClientRect().bottom > mid);
        const index = active < 0 ? this.pages.length - 1 : active;
        if (index === this.current) return;
        this.current = index;
        this.dataset.scene = this.pages[index].dataset.scene;
        this.frames.forEach((frame, i) => frame.classList.toggle('is-current', i === index));
      };
      const request = () => {
        if (!this.frame) this.frame = requestAnimationFrame(update);
      };
      const options = { signal: events.signal };
      window.addEventListener('scroll', request, { ...options, passive: true });
      window.addEventListener('resize', request, options);
      this.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#chapter-"]');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = this.pages.find((page) => page.id === link.hash.slice(1));
        if (!target) return;
        event.preventDefault();
        target.focus({ preventScroll: true });
        target.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }, options);
      this.addEventListener('shopify:block:select', (event) => {
        event.target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }, options);
      update();
      if (location.hash) this.pages.find((page) => '#' + page.id === location.hash)?.scrollIntoView();
    }

    disconnectedCallback() {
      this.events?.abort();
      cancelAnimationFrame(this.frame);
      this.frame = null;
      this.current = null;
      this.frames?.forEach((frame, i) => {
        this.pages[i].firstElementChild.replaceWith(frame);
      });
      this.classList.remove('is-ready');
    }
  });
}
