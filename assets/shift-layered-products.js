if (!customElements.get('shift-layered-products')) {
  customElements.define('shift-layered-products', class extends HTMLElement {
    disconnectedCallback() {
      this.listeners?.abort();
    }

    connectedCallback() {
      const pins = [...this.querySelectorAll('.shift-desk-pin')];
      if (!pins.length) return;
      this.listeners = new AbortController();
      const options = { signal: this.listeners.signal };
      const scene = this.querySelector('.shift-layered__scene');
      const stage = this.querySelector('.shift-desk-stage');
      const board = this.querySelector('.shift-desk-board');
      const dialog = this.querySelector('dialog');
      const expand = this.querySelector('[data-expand]');
      const reset = this.querySelector('[data-reset]');
      const controls = [...this.querySelectorAll('[data-piece]')];
      const living = this.dataset.room === 'living';
      const layouts = living ? [
        [[31, 70], [49, 56], [68, 75]],
        [[72, 60], [30, 73], [52, 63]],
        [[51, 71], [35, 55], [72, 65]],
        [[32, 58], [69, 55], [50, 72]],
      ] : [
        [[29, 65], [49, 86], [72, 57]],
        [[76, 62], [41, 81], [24, 55]],
        [[48, 61], [24, 86], [76, 81]],
      ];
      // Safe mounting rectangles in the four photographs, as percentages.
      const bounds = [[22, 81, 10, 88], [17, 84, 12, 83], [24, 87, 11, 74], [22, 82, 11, 76]];
      const positions = new Map();
      const layout = Number(this.dataset.index);
      const preset = this.dataset.preset;
      const [leftEdge, rightEdge, topEdge, floor] = living ? bounds[layout] : [2, 98, 0, 93];
      // Limit tall uploads by their height, and leave room for neighbouring pieces.
      for (const pin of pins) {
        const style = getComputedStyle(pin);
        const ratio = Number(style.getPropertyValue('--ratio'));
        const natural = parseFloat(style.getPropertyValue('--base-size')) || (living ? 16 : 25);
        const size = Math.min(natural * Number(pin.dataset.scale) / 100,
          (living ? 42 : 51) * ratio / 1.5, living ? 20 : 38);
        pin.style.setProperty('--size', size + '%');
      }

      let manual = false;
      const bit = (slot) => 1 << (Number(slot) - 1);
      const full = pins.reduce((mask, pin) => mask | bit(pin.dataset.piece), 0);
      let mask = full;
      const active = (pin) => Boolean(mask & bit(pin.dataset.piece));
      const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

      // Coordinates refer to the bottom centre of each piece, in percent of the scene.
      const place = (pin, x, y) => {
        const style = getComputedStyle(pin);
        const width = parseFloat(style.getPropertyValue('--size'));
        const height = 1.5 * width / parseFloat(style.getPropertyValue('--ratio'));
        y = clamp(y, living ? topEdge + height : 51, floor);
        const depth = living ? 1 : .8 + y * .003;
        x = clamp(x, leftEdge + width * depth / 2, rightEdge - width * depth / 2);
        positions.set(pin, [x, y]);
        pin.style.setProperty('--x', x + '%');
        pin.style.setProperty('--y', y + '%');
        pin.style.setProperty('--depth', depth);
        pin.style.zIndex = Math.round(y);
      };
      const arrange = () => {
        const anchor = (pin) => layouts[layout][pin.dataset.piece - 1];
        const visible = pins.filter(active).sort((a, b) => anchor(a)[0] - anchor(b)[0]);
        visible.forEach((pin, index) => {
          let point = anchor(pin);
          if (living && visible.length === 1) point = [50, 68];
          else if (visible.length === 1) point = [[50, 74], [38, 79], [62, 65]][layout];
          if (visible.length === 2) point = [[[32, 63], [66, 79]], [[34, 81], [69, 60]], [[35, 69], [70, 62]], [[34, 60], [66, 72]]][layout][index];
          if (preset === 'row') {
            const spacing = living ? 20 : 30;
            point = [50 + spacing * (index - (visible.length - 1) / 2), living ? 70 : 80];
          } else if (preset === 'mirror') {
            point = [leftEdge + rightEdge - point[0], point[1]];
          }
          place(pin, ...point);
        });
        manual = false;

      };
      const settle = (pin) => {
        const [x, y] = positions.get(pin);
        const widths = new Map(pins.map((item) => [item, parseFloat(getComputedStyle(item).getPropertyValue('--size'))]));
        const free = (a, b) => pins.every((other) => {
          if (other === pin || !active(other)) return true;
          const [u, v] = positions.get(other);
          if (living) {
            return Math.abs(u - a) >= (widths.get(pin) + widths.get(other)) / 2 + 1;
          }
          return Math.hypot((u - a) / 23, (v - b) / 17) >= 1;
        });
        // Find a nearby open spot when two bases would cover one another.
        if (!free(x, y)) {
          let best = Infinity;
          let point;
          const edge = widths.get(pin) / 2;
          const [start, end] = living ? [bounds[layout][0] + edge, bounds[layout][1] - edge] : [21, 79];
          for (let a = start; a <= end; a += 1) {
            for (let b = living ? y : 51; b <= (living ? y : 93); b += 2) {
              const distance = Math.hypot(a - x, (b - y) / 1.5);
              if (distance < best && free(a, b)) {
                point = [a, b];
                best = distance;
              }
            }
          }
          if (point) place(pin, ...point);
          else if (living) {
            const row = pins.filter(active).sort((a, b) => positions.get(a)[0] - positions.get(b)[0]);
            row.forEach((item, index) => place(item, 33 + index * 18, positions.get(item)[1]));
          }
        }
        manual = true;
        const [left, top] = positions.get(pin);
        this.querySelector('[data-placement]').textContent = 'Position ' + Math.round(left) + '% across, ' + Math.round(top) + '% down.';
      };
      const add = this.querySelector('[data-add-desk]');
      const message = this.querySelector('.shift-desk-message');
      const selected = () => controls.filter((control) =>
        control.matches('.shift-desk-switch[aria-pressed="true"]')
      );
      const total = this.querySelector('[data-total]');
      const currency = total.dataset.currency;
      const money = new Intl.NumberFormat(document.documentElement.lang || 'en', {
        style: 'currency', currency, currencyDisplay: 'narrowSymbol',
      });
      const pickers = [...this.querySelectorAll('[data-variant-picker]')];
      let busy = false;
      const updatePurchase = () => {
        const pieces = selected();
        const missing = pieces.filter((button) => !button.dataset.variant);
        const restricted = missing.some((button) => !button.closest('li').querySelector('[data-variant-picker]'));
        const cents = pieces.reduce((sum, button) => sum + Number(button.dataset.price), 0);
        const amount = missing.length ? '—' : money.format(cents / 100);
        total.textContent = missing.length || amount.includes(currency) ? amount : amount + ' ' + currency;
        add.disabled = busy || !pieces.length || !!missing.length;
        message.textContent = restricted ? 'Check options on the product page or remove that piece to continue.'
          : missing.length ? 'Choose options for each selected piece.' : '';
      };
      for (const picker of pickers) {
        const row = picker.closest('li');
        const button = row.querySelector('.shift-desk-switch');
        const link = row.querySelector('.shift-layered__product-link');
        const applyVariant = () => {
          const variant = picker.selectedOptions[0];
          if (!variant?.value || variant.disabled) return;
          button.dataset.variant = variant.value;
          button.dataset.price = variant.dataset.price;
          row.querySelector('[data-unit-price]').textContent = variant.dataset.print;
          const url = new URL(link.href);
          url.searchParams.set('variant', variant.value);
          link.href = url.href;
          const image = button.querySelector('img');
          if (image && variant.dataset.image) {
            image.removeAttribute('srcset');
            image.src = variant.dataset.image;
          }
        };
        applyVariant();
        picker.addEventListener('change', () => {
          applyVariant();
          updatePurchase();
        }, options);
      }
      const render = () => {
        controls.forEach((control) => {
          control.setAttribute('aria-pressed', String(Boolean(mask & bit(control.dataset.piece))));
        });
        pins.forEach((object) => {
          object.classList.toggle('is-removed', !(mask & bit(object.dataset.piece)));
        });
        for (const picker of pickers) {
          picker.hidden = !active(picker.closest('li').querySelector('.shift-desk-switch'));
        }
        if (!manual) arrange();
        expand.disabled = !mask;
        reset.textContent = mask ? (living ? 'Clear space' : 'Clear desk') : 'Restore all';
        updatePurchase();
      };

      add.addEventListener('click', async () => {
        if (add.disabled) return;
        const items = selected().map((button) => ({ id: button.dataset.variant, quantity: 1 }));
        if (!items.length || items.some((item) => !item.id)) return;
        const drawer = document.querySelector('cart-drawer');
        const sections = drawer?.getSectionsToRender().map((section) => section.id);
        const payload = { items, sections, sections_url: location.pathname };
        const label = add.textContent;
        const lock = (pending) => {
          busy = pending;
          [add, reset, ...controls, ...pickers].forEach((button) => { button.disabled = busy; });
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
          add.disabled = !mask || selected().some((button) => !button.dataset.variant);
        }
      }, { signal: this.listeners.signal });
      const select = (event) => {
        const button = event.target.closest('[data-piece], [data-reset]');
        if (!button || button.disabled) return;
        if (button === reset) {
          mask = mask ? 0 : full;
        } else {
          const pin = pins.find((item) => item.dataset.piece === button.dataset.piece);
          mask ^= bit(button.dataset.piece);
          if (manual && active(pin)) {
            if (!positions.has(pin)) place(pin, ...layouts[layout][pin.dataset.piece - 1]);
            settle(pin);
          }
          if (button === pin) this.querySelector('.shift-desk-switch[data-piece="' + pin.dataset.piece + '"]').focus({ preventScroll: true });
        }
        render();
      };
      this.addEventListener('click', select, options);
      this.addEventListener('shift:preview', () => {
        mask = full;
        manual = false;
        render();
      }, options);
      this.querySelector('[data-rewind]').addEventListener('click', arrange, options);
      expand.addEventListener('click', () => {
        dialog.append(board);
        dialog.showModal();
      }, options);
      dialog.querySelector('[data-close-desk]').addEventListener('click', () => dialog.close(), options);
      dialog.addEventListener('close', () => {
        stage.prepend(board);
        if (!this.hidden) expand.focus({ preventScroll: true });
      }, options);

      pins.forEach((pin) => {
        pin.disabled = false;
        let drag;
        let moved = false;
        pin.addEventListener('pointerdown', (event) => {
          if (!event.isPrimary || event.button !== 0) return;
          pin.setPointerCapture(event.pointerId);
          moved = false;
          drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: positions.get(pin), rect: scene.getBoundingClientRect() };
        }, options);
        pin.addEventListener('pointermove', (event) => {
          if (drag?.id !== event.pointerId) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (!moved && Math.hypot(dx, dy) < 5) return;
          moved = true;
          pin.classList.add('is-moving');
          place(pin, drag.start[0] + 100 * dx / drag.rect.width, drag.start[1] + 100 * dy / drag.rect.height);
        }, options);
        pin.addEventListener('lostpointercapture', () => {
          if (drag && moved) settle(pin);
          pin.classList.remove('is-moving');
          drag = null;
        }, options);
        pin.addEventListener('click', (event) => {
          if (dialog.open || (event.detail && moved)) event.stopPropagation();
        }, options);
        pin.addEventListener('keydown', (event) => {
          const step = event.shiftKey ? 6 : 2;
          const delta = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }[event.key];
          if (!delta) return;
          event.preventDefault();
          const [x, y] = positions.get(pin);
          place(pin, x + delta[0], y + delta[1]);
          settle(pin);
        }, options);
      });
      render();
      this.querySelectorAll('.shift-desk-switch, .shift-desk-tools, .shift-desk-label, .shift-desk-hint, .shift-desk-summary').forEach((el) => {
        el.hidden = false;
      });
    }
  });
}

if (!customElements.get('shift-studio')) {
  customElements.define('shift-studio', class extends HTMLElement {
    connectedCallback() {
      const group = this.querySelector('.shift-rooms');
      this.panels = [...this.querySelectorAll('shift-layered-products')];
      this.rooms = [...group.querySelectorAll('[data-room-choice]')];
      this.last = new Map();
      for (const button of this.rooms) {
        const room = button.dataset.roomChoice;
        button.hidden = !this.panels.some((panel) => panel.dataset.room === room);
        button.onclick = () => this.selectRoom(room);
      }
      group.hidden = this.rooms.filter((button) => !button.hidden).length < 2;
      this.hidden = !this.panels.length && !window.Shopify?.designMode;
      for (const panel of this.panels) {
        const tabs = panel.querySelector('.shift-desk-tools [role=group]');
        tabs.replaceChildren();
        for (const target of this.panels) {
          if (panel.dataset.room !== target.dataset.room) continue;
          const tab = document.createElement('button');
          tab.type = 'button';
          tab.dataset.arrange = target.dataset.index;
          tab.textContent = target.dataset.label;
          tab.setAttribute('aria-pressed', target === panel);
          tab.onclick = () => {
            if (target === panel) return;
            const modal = panel.querySelector('dialog[open]');
            modal?.close();
            this.activate(target);
            if (modal) {
              // Fullscreen remains available even after clearing a scene.
              const dialog = target.querySelector('dialog');
              dialog.append(target.querySelector('.shift-desk-board'));
              dialog.showModal();
            }
            target.querySelector('[data-arrange][aria-pressed=true]').focus({ preventScroll: true });
          };
          tabs.append(tab);
        }
      }
      const wrapper = this.closest('.shopify-section');
      if (window.Shopify?.designMode && wrapper) {
        this.onSelect = (event) => {
          const panel = this.panels.find((item) => item.dataset.block === event.detail.blockId);
          if (panel) this.activate(panel);
        };
        this.addEventListener('shopify:block:select', this.onSelect);
        this.wrapper = wrapper;
      }
      const retained = this.panels.find((item) => item.dataset.block === this.wrapper?.dataset.studioBlock);
      this.activate(retained || this.panels[0]);
    }

    disconnectedCallback() {
      if (this.onSelect) this.removeEventListener('shopify:block:select', this.onSelect);
    }

    selectRoom(room) {
      this.activate(this.last.get(room) || this.panels.find((panel) => panel.dataset.room === room));
    }

    activate(target) {
      if (!target) return;
      const room = target.dataset.room;
      this.last.set(room, target);
      if (this.wrapper) this.wrapper.dataset.studioBlock = target.dataset.block;
      this.panels.forEach((panel) => { panel.hidden = panel !== target; });
      this.rooms.forEach((button) => button.setAttribute('aria-pressed', button.dataset.roomChoice === room));
    }
  });
}
