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
