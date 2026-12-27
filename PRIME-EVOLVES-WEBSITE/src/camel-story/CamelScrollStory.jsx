import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createCamelEngine, T_START, T_END } from './camelEngine';
import './camelStory.css';

gsap.registerPlugin(ScrollTrigger);

const BASE = `${import.meta.env.BASE_URL}camel-story/`;

/** Put this where your hero logo image is now. The animation starts from its exact position and size. */
export function CamelLogo({ className = '', ...rest }) {
  return <img src={`${BASE}logo.webp`} alt="PRIME EVOLVES" data-camel-logo="" className={`camel-logo ${className}`} {...rest} />;
}

/**
 * children : your hero content (it must contain <CamelLogo />)
 * next     : the content shown on the Earth after the man falls
 * length   : how long the animation lasts, in % of the screen height (bigger = slower)
 */
export default function CamelScrollStory({ children, next, length = 500, className = '' }) {
  const root = useRef(null);
  const heroRef = useRef(null);
  const nextRef = useRef(null);
  const hasNext = Boolean(next);

  useLayoutEffect(() => {
    const stage = root.current;
    const heroEl = heroRef.current;
    const nextEl = nextRef.current;
    // People who turned off motion on their device get the normal page.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let dead = false;
    let engine;
    let tween;
    let observer;
    const logo = heroEl.querySelector('[data-camel-logo]');
    if (!logo) console.warn('CamelScrollStory: add <CamelLogo /> inside the hero.');

    stage.classList.add('is-animated');
    const story = { t: T_START };

    const draw = () => {
      if (!engine || dead) return;
      const s = engine.draw(story.t, { dark: hasNext });
      const k = stage.clientHeight / 1080;
      heroEl.style.transform = `translate3d(0,${-s.heroY * k}px,0)`;
      heroEl.style.visibility = story.t > 4.75 ? 'hidden' : 'visible';
      if (nextEl) {
        nextEl.style.transform = `translate3d(0,${(1 - s.next) * 52}%,0)`;
        nextEl.style.opacity = Math.min(1, s.next * 2);
        nextEl.style.visibility = s.next > 0.01 ? 'visible' : 'hidden';
      }
    };

    const measure = () => {
      if (!engine || dead) return;
      const k = engine.resize(stage.clientWidth, stage.clientHeight);
      heroEl.style.transform = 'none';
      const a = stage.getBoundingClientRect();
      const travel = (Math.max(stage.clientHeight, heroEl.scrollHeight) * 0.95) / k;
      if (logo) {
        const b = logo.getBoundingClientRect();
        engine.setHero({
          x: (b.left - a.left + b.width / 2) / k,
          y: (b.top - a.top + b.height / 2) / k,
          s: b.height / k / 348,
          travel,
        });
      } else engine.setHero({ x: stage.clientWidth / k / 2, travel });
      draw();
    };

    // The pin is created immediately, so sections below keep the right position while files load.
    const ctx = gsap.context(() => {
      tween = gsap.to(story, {
        t: T_END,
        ease: 'none',
        onUpdate: draw,
        scrollTrigger: { trigger: stage, start: 'top top', end: () => `+=${(window.innerHeight * length) / 100}`, pin: true, scrub: 0.8, invalidateOnRefresh: false },
      });
    }, stage);

    createCamelEngine({ base: BASE })
      .then((e) => {
        if (dead) return e.dispose();
        engine = e;
        const { halo, figures, glow, earth } = e.layers;
        [[halo, 'halo'], [figures, 'figures'], [glow, 'glow'], [earth, 'earth']].forEach(([el, n]) => {
          el.className = `camel-layer camel-${n}`;
          el.setAttribute('aria-hidden', 'true');
          stage.appendChild(el);
        });
        measure();
        if (logo) logo.style.opacity = 0; // the canvas now draws the same logo in the same place
        observer = new ResizeObserver(measure);
        observer.observe(stage);
        observer.observe(heroEl);
        document.fonts?.ready.then(measure);
        return undefined;
      })
      .catch((err) => {
        // No WebGL or a missing file: fall back to the normal page.
        console.error(err);
        if (dead) return;
        ctx.revert();
        stage.classList.remove('is-animated');
      });

    return () => {
      dead = true;
      observer?.disconnect();
      ctx.revert();
      tween?.kill();
      engine?.dispose();
      stage.classList.remove('is-animated');
      if (logo) logo.style.opacity = '';
      heroEl.removeAttribute('style');
      nextEl?.removeAttribute('style');
    };
  }, [length, hasNext]);

  return (
    <section ref={root} className={`camel-story ${className}`}>
      <div ref={heroRef} className="camel-hero">{children}</div>
      {hasNext && <div ref={nextRef} className="camel-next">{next}</div>}
    </section>
  );
}
