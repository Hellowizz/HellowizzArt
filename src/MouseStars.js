import { useEffect } from 'react';
import './MouseStars.css';

// Couleurs des étoiles, tirées au hasard
export const COLORS = ['#ffffff', '#fff3a3', '#ffc2ea', '#a8e6ff'];

// Une étoile au plus toutes les 45 ms, et 80 étoiles à l'écran maximum
const THROTTLE_MS = 45;
const MAX_STARS = 80;

export default function MouseStars() {
  useEffect(() => {
    // Pas d'effet sur écran tactile, ni pour les personnes qui réduisent les animations
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isCoarse || reduceMotion) return undefined;

    let lastSpawn = 0;
    let count = 0;

    const spawn = (x, y) => {
      if (count >= MAX_STARS) return;
      const star = document.createElement('div');
      const size = 6 + Math.random() * 10;
      star.className = 'mouse-star';
      star.style.left = `${x}px`;
      star.style.top = `${y}px`;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.background = COLORS[Math.floor(Math.random() * COLORS.length)];
      star.addEventListener('animationend', () => {
        star.remove();
        count -= 1;
      });
      document.body.appendChild(star);
      count += 1;
    };

    const onMove = (e) => {
      const now = performance.now();
      if (now - lastSpawn < THROTTLE_MS) return;
      lastSpawn = now;
      spawn(e.clientX, e.clientY);
    };

    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.querySelectorAll('.mouse-star').forEach((el) => el.remove());
    };
  }, []);

  return null;
}
