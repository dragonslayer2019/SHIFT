if (!customElements.get('shift-favorites')) {
  customElements.define('shift-favorites', class extends HTMLElement {
    connectedCallback() {
      const deck = this.querySelector('.paper-deck');
      const slides = [...deck.children];
      if (slides.length === 1) {
        this.setAttribute('data-ready', '');
        slides[0].dataset.side = '0';
        return;
      }
      if (!slides.length) return;
      const controls = this.querySelector('.paper-controls');
      const play = controls.querySelector('[data-play]');
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const n = slides.length;
      const abort = new AbortController();
      const on = (node, event, fn) => node.addEventListener(event, fn, { signal: abort.signal });
      let index = 0;
      const editing = window.Shopify?.designMode;
      let playing = !motion.matches && !editing;
      let visible = false;
      // The ring itself is the clock. Pausing it also suspends the next slide.
      const clock = play.querySelector('[data-remaining]').animate(
        [{ strokeDashoffset: '0' }, { strokeDashoffset: '100' }],
        { duration: 4000, fill: 'both' }
      );
      clock.pause();
      const overlays = [...document.querySelectorAll('dialog, cart-drawer, quick-add-modal')];
      const blocked = () => overlays.some((node) => node.matches('dialog[open], cart-drawer.active, quick-add-modal[open]'));
      let pressing = false;
      const schedule = () => {
        if (playing && visible && !pressing && !document.hidden && !blocked()) clock.play();
        else clock.pause();
      };
      const overlaysChanged = new MutationObserver(schedule);
      overlays.forEach((node) => overlaysChanged.observe(node, {
        attributes: true, attributeFilter: ['open', 'class'],
      }));
      const setPlay = (value) => {
        playing = value;
        play.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
        play.toggleAttribute('data-paused', !playing);
        schedule();
      };
      const show = (delta) => {
        clock.currentTime = 0;
        index = (index + delta + n) % n;
        slides.forEach((slide, i) => {
          const distance = (i - index + n) % n;
          const side = distance > n / 2 ? distance - n : distance;
          slide.dataset.side = String(side);
          slide.style.setProperty('--side', side);
          slide.inert = side !== 0;
        });
        controls.querySelector('[data-count]').textContent = (index + 1) + ' / ' + n;
        if (!playing) this.querySelector('[role=status]').textContent = slides[index].dataset.title;
        schedule();
      };
      if (editing) {
        // Keep the same product centered when Shopify replaces the section on a slider edit.
        const section = this.closest('.shopify-section');
        const focusBlock = (id) => {
          const target = slides.findIndex((slide) => slide.dataset.xiBlock === id);
          if (target < 0) return;
          section.dataset.xiSelection = id;
          setPlay(false);
          show(target - index);
        };
        if (section) {
          if (section.dataset.xiSelection) focusBlock(section.dataset.xiSelection);
          on(section, 'shopify:block:select', (event) => focusBlock(event.detail.blockId));
          on(section, 'shopify:block:deselect', () => delete section.dataset.xiSelection);
        }
      }
      clock.onfinish = () => show(1);
      const step = (direction) => {
        if (deck.contains(document.activeElement)) controls.querySelector('[data-step="' + direction + '"]').focus({preventScroll:true});
        show(direction);
      };
      on(play, 'click', () => setPlay(!playing));
      controls.querySelectorAll('[data-step]').forEach((button) => on(button, 'click', () => step(Number(button.dataset.step))));
      on(this, 'keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.target.closest('input,select,textarea,dialog,quick-add-modal')) return;
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      });
      on(this, 'focusin', ({target}) => {
        if (!play.contains(target) && target.matches(':focus-visible')) setPlay(false);
      });
      const release = () => {
        if (!pressing) return;
        pressing = false;
        schedule();
      };
      on(window, 'pointerup', release);
      on(window, 'pointercancel', release);
      on(window, 'blur', release);
      on(document, 'visibilitychange', schedule);
      on(motion, 'change', () => setPlay(false));
      let start;
      let swiped = false;
      on(deck, 'pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        pressing = true;
        schedule();
        swiped = false;
        start = [event.clientX, event.clientY];
      });
      on(deck, 'pointercancel', () => { start = null; });
      on(deck, 'pointerup', (event) => {
        if (!start || !event.isPrimary) return;
        const dx = event.clientX - start[0];
        const dy = event.clientY - start[1];
        start = null;
        if (Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.3)) {
          swiped = true;
          step(dx < 0 ? 1 : -1);
        }
      });
      deck.addEventListener('click', (event) => {
        if (swiped && event.detail) {
          event.preventDefault();
          event.stopImmediatePropagation();
        } else if (event.target === deck) {
          const rect = deck.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          if (x < .33 || x > .67) step(x < .5 ? -1 : 1);
        }
      }, {capture:true, signal:abort.signal});
      const watcher = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= .2;
        schedule();
      }, {threshold:[0,.2]});
      watcher.observe(this);
      this.setAttribute('data-ready', '');
      controls.hidden = false;
      show(0);
      setPlay(playing);
      this.cleanup = () => {
        abort.abort();
        watcher.disconnect();
        overlaysChanged.disconnect();
        clock.cancel();
      };
    }
    disconnectedCallback() { this.cleanup?.(); }
  });
}
