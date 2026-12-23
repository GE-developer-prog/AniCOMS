import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll-triggered reveal for elements marked with [data-reveal]
 * inside the returned scope. Cleans up every ScrollTrigger on unmount
 * and respects prefers-reduced-motion.
 */
export function useReveal(dependencies = []) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const elements = gsap.utils.toArray('[data-reveal]');
    const triggers = elements.map((element) =>
      gsap.fromTo(
        element,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 92%', once: true },
        },
      ),
    );
    return () => {
      triggers.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
}

export { gsap, ScrollTrigger };
