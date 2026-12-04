import '@testing-library/jest-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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

// jsdom has no PointerEvent, so fireEvent.pointerDown would drop pointerType and
// clientX; a MouseEvent that carries pointerType is enough for the handlers here.
if (!window.PointerEvent) {
  window.PointerEvent = class PointerEvent extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init);
      this.pointerType = init.pointerType ?? '';
    }
  };
}

// ScrollTrigger's 250 ms scroll check runs on a timer that outlives each file's
// jsdom and then throws, so every file registers it here and stops it at the end
gsap.registerPlugin(ScrollTrigger);
afterAll(() => ScrollTrigger.disable());
