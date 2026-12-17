if (!customElements.get('shift-layered-products')) {
  customElements.define(
    'shift-layered-products',
    class ShiftLayeredProducts extends HTMLElement {
      async connectedCallback() {
        this.objects = [...this.querySelectorAll('[data-layered-object]')];
        this.scene = this.querySelector('.shift-layered__scene');
        if (!this.objects.length) return;

        this.setupDesk();
        this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        this.frame = null;
        this.update = this.update.bind(this);
        this.requestUpdate = this.requestUpdate.bind(this);

        if (this.reduceMotion.matches) {
          this.showFinalState();
          return;
        }

        await this.prepareImages();
        if (!this.isConnected || this.editing || this.reduceMotion.matches) {
          this.showFinalState();
          return;
        }

        const initialProgress = this.getSceneProgress();
        if (initialProgress >= 0.9) {
          this.showFinalState();
          return;
        }

        this.applyProgress(initialProgress);
        this.classList.add('is-enhanced');
        window.addEventListener('scroll', this.requestUpdate, { passive: true });
        window.addEventListener('resize', this.requestUpdate, { passive: true });
      }

      setupDesk() {
        const controls = [...this.querySelectorAll('[data-piece]')];
        const reset = this.querySelector('[data-reset]');
        if (!reset || !controls.length) return;
        const bit = (slot) => 1 << (Number(slot) - 1);
        const full = this.objects.reduce((mask, object) => mask | bit(object.dataset.layeredObject), 0);
        let mask = full;
        const add = this.querySelector('[data-add-desk]');
        const message = this.querySelector('.shift-desk-message');
        const selected = () => controls.filter((control) =>
          control.matches('.shift-desk-switch[aria-pressed="true"]')
        );
        const render = () => {
          controls.forEach((control) => {
            control.setAttribute('aria-pressed', String(Boolean(mask & bit(control.dataset.piece))));
          });
          this.objects.forEach((object) => {
            object.classList.toggle('is-removed', !(mask & bit(object.dataset.layeredObject)));
          });
          this.querySelectorAll('[data-total]').forEach((total) => {
            total.hidden = Number(total.dataset.total) !== mask;
          });
          reset.textContent = mask ? 'Clear desk' : 'Restore all';
          const unavailable = selected().some((button) => !button.dataset.variant);
          add.disabled = !mask || unavailable;
          message.textContent = unavailable ? 'Open the selected pieces to check options and availability.' : '';
        };
        this.listeners = new AbortController();
        add.addEventListener('click', async () => {
          if (add.disabled) return;
          const items = selected().map((button) => ({ id: button.dataset.variant, quantity: 1 }));
          if (!items.length || items.some((item) => !item.id)) return;
          const drawer = document.querySelector('cart-drawer');
          const sections = drawer?.getSectionsToRender().map((section) => section.id);
          const payload = { items, sections, sections_url: location.pathname };
          const label = add.textContent;
          const lock = (busy) => {
            [add, reset, ...controls].forEach((button) => { button.disabled = busy; });
            add.textContent = busy ? 'Adding…' : label;
          };
          message.textContent = '';
          lock(true);
          try {
            const response = await fetch(window.routes.cart_add_url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(payload),
            });
            const cart = await response.json();
            if (!response.ok || cart.status) {
              message.textContent = typeof cart.description === 'string'
                ? cart.description : 'Check availability and try again.';
              return;
            }
            if (!drawer || !sections.every((id) => cart.sections?.[id])) {
              location.assign(window.routes.cart_url);
              return;
            }
            drawer.setActiveElement(add);
            drawer.classList.remove('is-empty');
            drawer.renderContents(cart);
            publish(PUB_SUB_EVENTS.cartUpdate, { source: 'shift-desk', cartData: cart });
          } catch {
            message.textContent = 'We couldn’t confirm the update. Check your cart before trying again.';
          } finally {
            lock(false);
          }
        }, { signal: this.listeners.signal });
        const select = (event) => {
          const button = event.target.closest('[data-piece], [data-reset]');
          if (!button || button.disabled) return;
          this.editing = true;
          this.stopMotion();
          this.showFinalState();
          if (event.type === 'shift:preview') mask = bit(button.dataset.piece);
          else if (button === reset) mask = mask ? 0 : full;
          else mask ^= bit(button.dataset.piece);
          render();
        };
        this.addEventListener('click', select, { signal: this.listeners.signal });
        this.addEventListener('shift:preview', select, { signal: this.listeners.signal });
        render();
        this.querySelectorAll('[data-piece], .shift-desk-hint, .shift-desk-summary').forEach((el) => {
          el.hidden = false;
        });
      }

      disconnectedCallback() {
        this.listeners?.abort();
        this.stopMotion();
      }

      stopMotion() {
        window.removeEventListener('scroll', this.requestUpdate);
        window.removeEventListener('resize', this.requestUpdate);
        if (this.frame) cancelAnimationFrame(this.frame);
        this.frame = null;
      }

      requestUpdate() {
        if (this.frame) return;
        this.frame = requestAnimationFrame(this.update);
      }

      update() {
        this.frame = null;
        const overall = this.getSceneProgress();
        this.applyProgress(overall);

        if (overall >= 1) this.classList.add('is-settled');
        else this.classList.remove('is-settled');
      }

      getSceneProgress() {
        const rect = this.scene.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const start = viewportHeight * 0.82;
        const end = viewportHeight * 0.38;
        return Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      }

      applyProgress(overall) {
        const ranges = [
          [0.05, 0.4],
          [0.25, 0.65],
          [0.5, 0.9],
        ];
        const desktopMotion = [
          { x: -48, y: 36, angle: -1.8 },
          { x: 0, y: 52, angle: 1.3 },
          { x: 48, y: 34, angle: -1.2 },
        ];
        const mobileMotion = [
          { x: -24, y: 22, angle: 0 },
          { x: 0, y: 28, angle: 0 },
          { x: 24, y: 22, angle: 0 },
        ];
        const motion = window.matchMedia('(max-width: 749px)').matches ? mobileMotion : desktopMotion;

        this.objects.forEach((object, index) => {
          const [start, end] = ranges[index];
          const linear = Math.min(1, Math.max(0, (overall - start) / (end - start)));
          const progress = linear * linear * (3 - 2 * linear);
          const remaining = 1 - progress;
          object.style.setProperty('--shift-layer-progress', progress.toFixed(3));
          object.style.setProperty('--shift-layer-offset-x', `${(remaining * motion[index].x).toFixed(2)}px`);
          object.style.setProperty('--shift-layer-offset-y', `${(remaining * motion[index].y).toFixed(2)}px`);
          object.style.setProperty('--shift-layer-angle', `${(remaining * motion[index].angle).toFixed(3)}deg`);
        });
      }

      prepareImages() {
        const images = [...this.scene.querySelectorAll('img')];
        return Promise.allSettled(
          images.map((image) => {
            if (image.complete && image.naturalWidth > 0) return Promise.resolve();
            if (typeof image.decode === 'function') return image.decode();
            return new Promise((resolve) => {
              image.addEventListener('load', resolve, { once: true });
              image.addEventListener('error', resolve, { once: true });
            });
          })
        );
      }

      showFinalState() {
        this.classList.remove('is-enhanced');
        this.objects.forEach((object) => {
          object.style.setProperty('--shift-layer-progress', '1');
          object.style.setProperty('--shift-layer-offset-x', '0px');
          object.style.setProperty('--shift-layer-offset-y', '0px');
          object.style.setProperty('--shift-layer-angle', '0deg');
        });
      }
    }
  );
}
