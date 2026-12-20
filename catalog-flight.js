// Independent, uniformly scaled catalog images travel between real DOM anchors.
// The approved assembled photograph is revealed at landing, without distortion.
const clamp = value => Math.min(1, Math.max(0, value));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

const anchors = {
  brass: { sheet: [170, 476, 245], wire: [212, 255, 180], rod: [122, 468, 68], hex: [181, 468, 64], tube: [242, 468, 74], ingot: [165, 623, 195] },
  bronze: { sheet: [398, 476, 235], wire: [419, 255, 180], rod: [343, 468, 68], hex: [398, 468, 64], tube: [456, 468, 74], ingot: [397, 623, 195] },
  copper: { sheet: [638, 476, 235], wire: [617, 255, 180], rod: [558, 468, 68], hex: [619, 468, 64], tube: [681, 468, 74] },
  aluminum: { sheet: [862, 476, 245], wire: [814, 255, 180], rod: [789, 468, 68], hex: [851, 468, 64], tube: [916, 468, 74], ingot: [882, 623, 195] },
};

export class CatalogFlight {
  constructor(atlas, onFrame) {
    this.atlas = atlas;
    this.onFrame = onFrame;
    this.active = false;
    this.progress = 0;
    this.frame = 0;
    this.items = [];
    this.layer = document.createElement('div');
    this.layer.className = 'flight-layer';
    this.layer.setAttribute('aria-hidden', 'true');
    document.body.append(this.layer);
  }

  start(material, onComplete) {
    this.cancel();
    this.material = material;
    this.progress = 0;
    this.active = true;
    this.onComplete = onComplete;
    const pallet = document.querySelector('[data-sprite="pallet"]').getBoundingClientRect();
    const sceneScale = pallet.width / 1048;
    this.items = material.types.map((kind, index) => {
      const id = `${material.id}-${kind.id}`;
      const item = this.atlas.sprites[id];
      const source = document.querySelector(`[data-thumbnail="${id}"]`);
      const rect = source.querySelector('svg').getBoundingClientRect();
      const startScale = Math.min(rect.width / item.width, rect.height / item.height);
      const [targetX, targetY, targetWidth] = anchors[material.id][kind.id];
      const endScale = targetWidth * sceneScale / item.width;
      const start = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, scale: startScale };
      const end = { x: pallet.left + targetX * sceneScale, y: pallet.top + targetY * sceneScale, scale: endScale };
      const element = document.createElement('div');
      element.className = 'flight-item';
      element.dataset.product = id;
      element.dataset.startX = start.x;
      element.dataset.startY = start.y;
      element.dataset.endX = end.x;
      element.dataset.endY = end.y;
      element.style.width = `${item.width}px`;
      element.style.height = `${item.height}px`;
      element.style.zIndex = kind.id === 'sheet' ? '1' : String(10 + index);
      const clipId = `flight-clip-${id}`;
      element.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.width} ${item.height}" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="${clipId}"><polygon points="${item.polygon}"/></clipPath></defs><g clip-path="url(#${clipId})"><image href="${this.atlas.image}" x="${-item.x}" y="${-item.y}" width="${this.atlas.width}" height="${this.atlas.height}"/></g></svg>`;
      this.layer.append(element);
      source.classList.add('is-in-flight');
      const arc = innerWidth <= 700 ? 45 + index * 6 : Math.min(195, 85 + Math.abs(end.x - start.x) * .12 + index * 8);
      return { element, source, start, end, item, arc };
    });
    document.documentElement.classList.add('flight-running');
    const started = performance.now();
    const duration = 1150;
    const tick = now => {
      this.progress = clamp((now - started) / duration);
      this.draw(this.progress);
      this.onFrame();
      if (this.progress < 1) this.frame = requestAnimationFrame(tick);
      else {
        this.active = false;
        this.layer.replaceChildren();
        document.documentElement.classList.remove('flight-running');
        const done = this.onComplete;
        this.onComplete = null;
        done?.();
      }
    };
    this.draw(0);
    this.onFrame();
    this.frame = requestAnimationFrame(tick);
  }

  draw(progress) {
    const t = ease(progress);
    for (const { element, start, end, item, arc } of this.items) {
      const scale = mix(start.scale, end.scale, t);
      const x = mix(start.x, end.x, t) - item.width * scale / 2;
      const y = mix(start.y, end.y, t) - Math.sin(Math.PI * progress) * arc - item.height * scale / 2;
      element.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
      element.style.opacity = String(1 - clamp((progress - .84) / .16));
    }
  }

  restoreCards() {
    for (const { source } of this.items) source.classList.remove('is-in-flight');
  }

  cancel() {
    cancelAnimationFrame(this.frame);
    this.restoreCards();
    this.layer.replaceChildren();
    document.documentElement.classList.remove('flight-running');
    this.active = false;
    this.progress = 0;
    this.items = [];
    this.onComplete = null;
    this.material = null;
  }
}
