// Play once on arrival. Hidden room poses are observed again when their zone opens.
if (!customElements.get('shift-xi') && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      target.querySelector('img').decode().then(() => {
        if (target.isConnected) target.classList.add('has-arrived');
      }).catch(() => target.classList.add('is-missing'));
    });
  }, { threshold: .3 });

  customElements.define('shift-xi', class extends HTMLElement {
    connectedCallback() {
      observer.observe(this);
    }
    disconnectedCallback() {
      observer.unobserve(this);
    }
  });
}

// Fixed mode. Never follow individual slides or subscribe to their four-second timer.
if (!customElements.get('shift-companion')) {
  customElements.define('shift-companion', class extends HTMLElement {
    connectedCallback() {
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const events = new AbortController();
      const options = { signal: events.signal, passive: true };
      let areas = [];
      let frame;
      let timer;
      let requested;
      let current;
      let active;
      const render = async (pose) => {
        if (pose === current) { this.hidden = false; return; }
        const image = new Image();
        image.alt = '';
        image.src = this.dataset[pose];
        try { await image.decode(); } catch {
          if (pose === requested) this.hidden = true;
          return;
        }
        if (pose !== requested || events.signal.aborted) return;
        this.replaceChildren(image);
        this.dataset.pose = current = pose;
        this.hidden = false;
        queue();
        if (!motion.matches && image.animate) {
          image.animate([{ opacity: .35, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }],
            { duration: 210, easing: 'ease-out' });
        }
      };
      const update = () => {
        frame = null;
        const mid = innerHeight * .48;
        let next;
        let distance = Infinity;
        for (const area of areas) {
          const rect = area.getBoundingClientRect();
          if (!rect.height || rect.bottom <= 0 || rect.top >= innerHeight) continue;
          // A small dead band keeps poses steady near section boundaries.
          const gap = Math.max(rect.top - mid, mid - rect.bottom, 0) - (area === active ? 22 : 0);
          if (gap < distance) { next = area; distance = gap; }
        }
        // A short footer may never reach the viewport midpoint.
        if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
          const footer = document.querySelector('footer.footer');
          if (footer?.getBoundingClientRect().height) next = footer;
        }
        active = next;
        let pose = this.dataset.default;
        if (next?.matches('footer')) pose = 'thanks';
        else if (next?.matches('shift-studio')) {
          const panel = next.querySelector('[data-room]:not([hidden])');
          const index = panel?.querySelector('.shift-layered__scene')?.dataset.style || 0;
          pose = panel?.dataset.room === 'living' ? ['fridge', 'kitchen', 'sofa', 'tv'][index] || 'read' : 'laptop';
        } else if (next?.matches('.shift-founder')) pose = 'move';
        else if (next?.matches('.shift-section--paths, shift-story')) pose = 'read';
        else if (next?.matches('shift-favorites, .related-products, #product-grid')) pose = 'basket';
        else if (next?.matches('.shift-section--hero')) pose = 'hello';
        // Yield to controls at the fixed anchor, especially on narrow screens.
        const box = this.getBoundingClientRect();
        if (box.width) {
          // Sample the figure from head to feet. Disabled buttons can be
          // transparent to hit testing, so check their bounds separately.
          const x = box.left + box.width / 2;
          const protectedArea = 'button, input, select, textarea, .button, [role="button"], .shift-desk-board, h1, h2, h3, p, .price, a:not(.shift-path__link)';
          const overlaps = [0.06, 0.27, 0.5, 0.73, 0.96].some((part) =>
            document.elementFromPoint(x, box.top + box.height * part)?.closest(protectedArea)
          ) || Array.from(document.querySelectorAll('[data-add-desk], .product-form__submit')).some((button) => {
            const rect = button.getBoundingClientRect();
            return rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top;
          });
          this.toggleAttribute('data-yield', overlaps);
        }
        if (pose === requested) return;
        requested = pose;
        clearTimeout(timer);
        timer = setTimeout(() => render(pose), current ? 140 : 0);
      };
      const queue = () => { frame ??= requestAnimationFrame(update); };
      const changes = new MutationObserver(queue);
      const refresh = () => {
        areas = document.querySelectorAll('.shift-section--hero, shift-favorites, .shift-founder, .shift-section--paths, shift-studio, shift-story, main product-info, #product-grid, .related-products, footer.footer');
        changes.disconnect();
        document.querySelectorAll('shift-studio').forEach((studio) => changes.observe(studio, {
          subtree: true, attributes: true, attributeFilter: ['data-style', 'hidden'],
        }));
        queue();
      };
      window.addEventListener('scroll', queue, options);
      window.addEventListener('resize', queue, options);
      window.addEventListener('pageshow', refresh, options);
      document.addEventListener('shopify:section:load', refresh, options);
      document.addEventListener('shopify:section:unload', refresh, options);
      refresh();
      this.cleanup = () => {
        events.abort();
        changes.disconnect();
        clearTimeout(timer);
        cancelAnimationFrame(frame);
      };
    }
    disconnectedCallback() { this.cleanup?.(); }
  });
}
