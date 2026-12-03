import '@testing-library/jest-dom';

// jsdom lacks matchMedia; report reduced-motion = true so GSAP/scroll effects stay dormant.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

// jsdom has no canvas; answering null keeps canvas components on their still
// picture instead of logging "Not implemented" for every getContext call.
HTMLCanvasElement.prototype.getContext = () => null;
