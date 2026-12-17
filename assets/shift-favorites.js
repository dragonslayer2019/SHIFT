if (!customElements.get('shift-favorites')) {
  customElements.define('shift-favorites', class extends HTMLElement {
    connectedCallback() {
      const deck = this.querySelector('.paper-deck');
      const slides = [...deck.children];
      if (slides.length < 2) return;
      const controls = this.querySelector('.paper-controls');
      const play = controls.querySelector('[data-play]');
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const n = slides.length;
      const abort = new AbortController();
      const on = (node, event, fn) => node.addEventListener(event, fn, { signal: abort.signal });
      let index = 0;
      let playing = !motion.matches;
      let visible = false;
      let hover = false;
      let timer;
      const schedule = () => {
        clearTimeout(timer);
        if (!playing || !visible || hover || document.hidden) return;
        timer = setTimeout(() => {
          if (document.querySelector('dialog[open], cart-drawer.active, quick-add-modal[open]')) schedule();
          else show(1);
        }, 6500);
      };
      const setPlay = (value) => {
        playing = value;
        play.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
        play.toggleAttribute('data-paused', !playing);
        schedule();
      };
      const show = (delta) => {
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
      const step = (direction) => {
        setPlay(false);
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
      on(this, 'focusin', ({target}) => { if (!play.contains(target)) setPlay(false); });
      on(this, 'pointerenter', (event) => { hover = event.pointerType === 'mouse'; schedule(); });
      on(this, 'pointerleave', () => { hover = false; schedule(); });
      on(document, 'visibilitychange', schedule);
      on(motion, 'change', () => setPlay(false));
      let start;
      let swiped = false;
      on(deck, 'pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0) return;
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
        visible = entry.intersectionRatio >= .35;
        schedule();
      }, {threshold:[0,.35]});
      watcher.observe(this);
      this.setAttribute('data-ready', '');
      controls.hidden = false;
      show(0);
      setPlay(playing);
      this.cleanup = () => { abort.abort(); watcher.disconnect(); clearTimeout(timer); };
    }
    disconnectedCallback() { this.cleanup?.(); }
  });
}
