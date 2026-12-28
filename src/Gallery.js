import { useLayoutEffect, useRef } from 'react';
import { useMediaQuery } from 'react-responsive';
import './Card.css';
import './Gallery.css';
import characters from './characters.js';
import { COLORS } from './MouseStars.js';

// La bande est répétée pour boucler ; trois copies couvrent aussi les écrans très larges
const COPIES = 3;

// Vitesse du défilement automatique vers la gauche, en pixels par milliseconde
const AUTO_SPEED = 0.03;
// Temps que met la vitesse à revenir au défilement automatique
const EASE_MS = 400;
// Vitesse donnée par les flèches du clavier, en pixels par milliseconde
const KEY_SPEED = 1;

// Étoile : opacité, distance sur laquelle elle s'efface aux bords de l'écran,
// rotation par pixel parcouru et distance entre deux couleurs
const STAR_OPACITY = 0.7;
const STAR_ACTIVE_OPACITY = 0.9; // survolée ou tenue
const STAR_FADE_PX = 10;
const STAR_DEG_PER_PX = 1.2;
const STAR_COLOR_PX = 90;

// Mouvement permanent de l'étoile : rotation (degrés par milliseconde), rebond
// (hauteur en pixels, durée d'un rebond) et variation de taille (+/- 15 %)
const STAR_SPIN = 0.09;
const BOUNCE_PX = 26;
const BOUNCE_MS = 900;
const PULSE = 0.15;
const PULSE_MS = 2300;
// Taille quand on la tient : elle grossit et cesse de rebondir, pour rester sous la souris
const HELD_SCALE = 1.25;
const HELD_EASE_MS = 120;

// Scintillement : de petites étoiles jaillissent à intervalles aléatoires, puis disparaissent
const TWINKLE_MIN_MS = 1500;
const TWINKLE_MAX_MS = 5000;
const TWINKLE_COUNT = 12;
const TWINKLE_DURATION_MS = 500;

const randomBetween = (min, max) => min + Math.random() * (max - min);

// Fait jaillir des étoiles, semblables à celles qui suivent la souris, du centre de la forme
const twinkle = (container, shape) => {
	const origin = container.getBoundingClientRect();
	const box = shape.getBoundingClientRect();
	const x = box.left + box.width / 2 - origin.left;
	const y = box.top + box.height / 2 - origin.top;

	for (let i = 0; i < TWINKLE_COUNT; i++) {
		// Réparties tout autour, avec un peu d'irrégularité
		const angle = 2 * Math.PI * (i + randomBetween(-0.4, 0.4)) / TWINKLE_COUNT;
		const distance = randomBetween(45, 100);
		const size = randomBetween(6, 16);
		const spark = document.createElement('div');
		spark.className = 'gallery-spark';
		Object.assign(spark.style, {
			left: `${x - size / 2}px`,
			top: `${y - size / 2}px`,
			width: `${size}px`,
			height: `${size}px`,
			background: COLORS[Math.floor(Math.random() * COLORS.length)],
		});
		container.appendChild(spark);
		const end = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
		spark.animate([
			{ transform: 'translate(0, 0) scale(0.2) rotate(0deg)', opacity: 1 },
			{ opacity: 1, offset: 0.4 },
			{ transform: `${end} scale(1) rotate(120deg)`, opacity: 0 },
		], { duration: TWINKLE_DURATION_MS, easing: 'ease-out', fill: 'forwards' }).onfinish = () => spark.remove();
	}
};

// Deux images par colonne, dans l'ordre de characters.js. La largeur de la colonne
// est calculée pour que ses deux images, entières et sans déformation, remplissent
// exactement la hauteur de la page.
const columns = Array.from({ length: Math.floor(characters.length / 2) }, (_, col) => {
	const pair = characters.slice(col * 2, col * 2 + 2);
	// Largeur de la colonne rapportée à la hauteur de la page
	const ratio = 1 / pair.reduce((sum, { width, height }) => sum + height / width, 0);
	return {
		ratio,
		tiles: pair.map(({ name, src, url, width, height }) => ({ name, src, url, share: ratio * height / width })),
	};
});

// Opacité du halo des images, en hexadécimal : 00 invisible, 80 moitié, ff opaque
const HALO_ALPHA = '80';
// Couleurs des étoiles, transmises au CSS pour la respiration des images (tile-breathe)
const haloColors = Object.fromEntries(COLORS.map((color, i) => [`--halo-${i + 1}`, color + HALO_ALPHA]));

// Fait avancer le mouvement de l'étoile et renvoie sa transformation
const starTransform = (m, dt, reduceMotion) => {
	if (reduceMotion) return `rotate(${m.angle}deg)`;
	m.time += dt;
	m.angle += STAR_SPIN * dt;
	// Passe en douceur de 0 (libre) à 1 (tenue)
	m.held += ((m.grabbed ? 1 : 0) - m.held) * (1 - Math.exp(-dt / HELD_EASE_MS));
	const free = 1 - m.held;

	// 0 au sol, 1 au sommet
	const height = Math.abs(Math.sin(Math.PI * m.time / BOUNCE_MS));
	// S'écrase un peu en touchant le sol
	const squash = 0.18 * Math.max(0, 1 - height * 4) * free;
	const scale = free * (1 + PULSE * Math.sin(2 * Math.PI * m.time / PULSE_MS)) + m.held * HELD_SCALE;
	return `translateY(${-BOUNCE_PX * height * free}px) scale(${scale * (1 + squash)}, ${scale * (1 - squash)}) rotate(${m.angle}deg)`;
};

// Image d'un personnage. Avec un lien vers Toyhouse, toute l'image est cliquable sur
// ordinateur (nouvel onglet, comme les icônes de l'accueil) ; sur écran tactile, seul
// « voir plus » l'est (même fenêtre), pour faire défiler au doigt sans ouvrir de page.
// Les copies ne servent qu'à la boucle : elles sont ignorées par le clavier et les
// lecteurs d'écran.
function Tile ({ name, src, url, share, isCopy, isDesktop, onFocus }) {
	const style = { height: `${share * 100}%` };
	const image = <img src={src} alt={isCopy ? '' : name} draggable={false} />;
	if (!url) return <div className="gallery-tile" style={style}>{image}</div>;

	const link = {
		href: url,
		draggable: false,
		tabIndex: isCopy ? -1 : undefined,
		'aria-hidden': isCopy || undefined,
		onFocus,
	};
	const more = (
		<>
			voir plus
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
				<path d="M3 12h17M13 5l7 7-7 7" />
			</svg>
		</>
	);

	if (isDesktop) {
		return (
			<a className="gallery-tile" style={style} target="_blank" rel="noopener noreferrer" {...link}>
				{image}
				<span className="gallery-more" aria-hidden="true">{more}</span>
			</a>
		);
	}
	return (
		<div className="gallery-tile" style={style}>
			{image}
			<a className="gallery-more" aria-label={`Voir plus : ${name}`} {...link}>{more}</a>
		</div>
	);
}

export default function Gallery ({ state, onSlideEnd }) {
	// Ordinateur : on défile avec l'étoile. Écran tactile : directement au doigt.
	const isDesktop = useMediaQuery({ query: '(hover: hover) and (pointer: fine)' });
	const trackRef = useRef(null);
	const starRef = useRef(null);
	const shapeRef = useRef(null);
	const sparksRef = useRef(null);
	// Dans une ref : ces valeurs changent à chaque image, sans re-rendu.
	// width : largeur d'une copie de la bande ; span : course de l'étoile
	const motion = useRef({ offset: null, speed: 0, grabbed: false, lastX: 0, lastTime: 0, width: 1, span: 1, angle: 0, travel: 0, time: 0, held: 0, hovered: false, opacity: STAR_OPACITY, nextTwinkle: TWINKLE_MIN_MS });

	// useLayoutEffect et non useEffect : son nettoyage a lieu dès le retrait de la page.
	// Avec useEffect il est différé, et tick pouvait tourner une fois de trop sans la bande.
	useLayoutEffect(() => {
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const cruise = reduceMotion ? 0 : AUTO_SPEED;
		const m = motion.current;
		m.speed = cruise;
		let previous = performance.now();
		let frame;

		const tick = (now) => {
			const track = trackRef.current;
			const star = starRef.current;
			const shape = shapeRef.current;
			// Borné : pas de saut au retour sur un onglet resté en arrière-plan
			const dt = Math.min(Math.max(now - previous, 0), 50);
			previous = now;

			// La bande contient plusieurs copies : on boucle sur la largeur d'une seule
			m.width = track.getBoundingClientRect().width / COPIES;
			// Au départ, l'étoile est au milieu de l'écran
			if (m.offset === null) m.offset = m.width / 2;

			if (!m.grabbed) {
				m.speed += (cruise - m.speed) * (1 - Math.exp(-dt / EASE_MS));
				m.offset += m.speed * dt;
			}
			m.offset = ((m.offset % m.width) + m.width) % m.width;
			track.style.transform = `translate3d(${-m.offset}px, 0, 0)`;

			frame = requestAnimationFrame(tick);
			// Pas d'étoile sur écran tactile
			if (!star) return;

			// Comme une barre de défilement, l'étoile va à l'inverse des images. Un tour
			// de bande = une traversée de l'écran, puis elle réapparaît de l'autre côté.
			m.span = track.parentElement.clientWidth - star.offsetWidth;
			const progress = m.offset / m.width;
			const x = progress * m.span;
			const edge = Math.min(1, x / STAR_FADE_PX, (m.span - x) / STAR_FADE_PX);
			star.style.transform = `translate3d(${x}px, 0, 0)`;
			const active = m.hovered || m.grabbed;
			m.opacity += ((active ? STAR_ACTIVE_OPACITY : STAR_OPACITY) - m.opacity) * (1 - Math.exp(-dt / HELD_EASE_MS));
			star.style.opacity = m.opacity * edge;
			// Halo renforcé, voir Gallery.css
			star.classList.toggle('gallery-star-active', active);
			star.setAttribute('aria-valuenow', Math.round(progress * 100));
			shape.style.transform = starTransform(m, dt, reduceMotion);
			shape.style.backgroundColor = COLORS[Math.floor(m.travel / STAR_COLOR_PX) % COLORS.length];

			// Pas de scintillement quand l'étoile est survolée, tenue ou effacée au bord de l'écran :
			// l'attente repart alors de zéro. (Animations réduites : m.time n'avance pas.)
			const canTwinkle = !active && edge === 1;
			if (canTwinkle && m.time >= m.nextTwinkle) twinkle(sparksRef.current, shape);
			if (!canTwinkle || m.time >= m.nextTwinkle) m.nextTwinkle = m.time + randomBetween(TWINKLE_MIN_MS, TWINKLE_MAX_MS);
		};

		tick(previous);
		return () => cancelAnimationFrame(frame);
	}, []);

	const onPointerDown = (e) => {
		if (e.button !== 0 || !e.isPrimary) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		Object.assign(motion.current, { grabbed: true, speed: 0, lastX: e.clientX });
	};

	const onPointerMove = (e) => {
		const m = motion.current;
		if (!m.grabbed || !e.isPrimary) return;
		const delta = e.clientX - m.lastX;
		m.lastX = e.clientX;
		m.offset += delta * m.width / m.span;
		m.angle += delta * STAR_DEG_PER_PX;
		m.travel += Math.abs(delta);
	};

	const release = (e) => {
		if (e.isPrimary) motion.current.grabbed = false;
	};

	// Écran tactile : la bande suit le doigt et garde un peu d'élan. Pas de capture du
	// pointeur : elle empêcherait les appuis sur « voir plus ».
	const onTouchDown = (e) => {
		if (!e.isPrimary) return;
		Object.assign(motion.current, { grabbed: true, speed: 0, lastX: e.clientX, lastTime: performance.now() });
	};

	const onTouchMove = (e) => {
		const m = motion.current;
		if (!m.grabbed || !e.isPrimary) return;
		const now = performance.now();
		const delta = m.lastX - e.clientX;
		m.offset += delta;
		m.speed = 0.7 * m.speed + 0.3 * (delta / Math.max(now - m.lastTime, 1));
		m.lastX = e.clientX;
		m.lastTime = now;
	};

	const onTouchEnd = (e) => {
		const m = motion.current;
		if (!m.grabbed || !e.isPrimary) return;
		// Doigt immobile avant de lâcher : pas d'élan
		if (performance.now() - m.lastTime > 80) m.speed = 0;
		m.grabbed = false;
	};

	const touchHandlers = isDesktop ? {} : {
		onPointerDown: onTouchDown,
		onPointerMove: onTouchMove,
		onPointerUp: onTouchEnd,
		onPointerCancel: onTouchEnd,
	};

	// Souris seulement : au doigt, le survol resterait actif après l'appui
	const onPointerEnter = (e) => {
		if (e.pointerType === 'mouse') motion.current.hovered = true;
	};

	const onPointerLeave = () => {
		motion.current.hovered = false;
	};

	// Au clavier (Tab), amène l'image sélectionnée à l'écran, au milieu si possible
	const showFocused = (e) => {
		if (!e.currentTarget.matches(':focus-visible')) return;
		const column = e.currentTarget.closest('.gallery-column');
		// Jamais négatif : la boucle afficherait sinon une copie à la place de l'image sélectionnée
		motion.current.offset = Math.max(0, column.offsetLeft - (window.innerWidth - column.offsetWidth) / 2);
	};

	const onKeyDown = (e) => {
		if (e.key === 'ArrowRight') motion.current.speed = KEY_SPEED;
		if (e.key === 'ArrowLeft') motion.current.speed = -KEY_SPEED;
	};

	return (
		<div
			className={`gallery gallery-${state}`}
			onAnimationEnd={(e) => { if (e.target === e.currentTarget) onSlideEnd(); }}
		>
			{/* icon-chip : même halo au survol que les icônes, voir Card.css */}
			<div className="gallery-back icon-chip">
				<a href="#accueil" aria-label="Retour">
					<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
						<path d="M20.5 12H4M11 4.5L3.5 12l7.5 7.5" />
					</svg>
				</a>
			</div>
			<div ref={trackRef} className="gallery-track" style={haloColors} {...touchHandlers}>
				{Array.from({ length: COPIES }, (_, copy) => columns.map(({ ratio, tiles }, col) => (
					<div key={`${copy}-${col}`} className="gallery-column" style={{ '--ratio': ratio }}>
						{tiles.map((tile) => (
							<Tile key={tile.name} {...tile} isCopy={copy > 0} isDesktop={isDesktop} onFocus={showFocused} />
						))}
					</div>
				)))}
			</div>
			{isDesktop && (
				<>
					{/* Étoiles du scintillement, ajoutées par twinkle() */}
					<div ref={sparksRef} className="gallery-sparks" aria-hidden="true" />
					{/* Barre de défilement en forme d'étoile */}
					<div
						ref={starRef}
						className="gallery-star"
						role="slider"
						tabIndex={0}
						aria-label="Faire défiler les personnages"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={50}
						onPointerEnter={onPointerEnter}
						onPointerLeave={onPointerLeave}
						onPointerDown={onPointerDown}
						onPointerMove={onPointerMove}
						onPointerUp={release}
						onPointerCancel={release}
						onKeyDown={onKeyDown}
					>
						<div className="gallery-star-shadow">
							<div ref={shapeRef} className="gallery-star-shape" />
						</div>
					</div>
				</>
			)}
		</div>
	);
}
