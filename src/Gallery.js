import { useLayoutEffect, useRef } from 'react';
import { useMediaQuery } from 'react-responsive';
import './Card.css';
import './Gallery.css';
import characters from './characters.js';
import { COLORS } from './MouseStars.js';
import BackArrow from './BackArrow.js';
import { HOME } from './navigation.js';

// La bande est répétée pour boucler, assez de fois pour couvrir aussi les écrans très larges.
// Sur ordinateur, une colonne sur deux défile en sens inverse : avec 7 colonnes, le motif
// ne se répète que toutes les deux bandes, d'où une boucle deux fois plus longue.
const TOUCH_STRIPS = { copies: 3, loop: 1 };
const DESKTOP_STRIPS = { copies: 4, loop: 2 };

// Vitesse du défilement automatique vers la gauche, en pixels par milliseconde
const AUTO_SPEED = 0.03;
// Temps que met la vitesse à revenir au défilement automatique
const EASE_MS = 400;
// Vitesse donnée par les flèches du clavier, en pixels par milliseconde
const KEY_SPEED = 1;

// Défilement vertical : temps que met la page à rejoindre la position demandée à la molette
const WHEEL_EASE_MS = 110;
// Hauteur d'une ligne, pour les souris qui comptent en lignes et non en pixels
const WHEEL_LINE_PX = 40;
// Pause à partir de laquelle un nouveau coup de molette compte comme un autre geste
const WHEEL_PAUSE_MS = 200;
// Sur ordinateur, une fois la molette arrêtée, les colonnes s'alignent sur l'image suivante,
// ou reviennent à la précédente si on a à peine bougé (en part d'image)
const SNAP_PAUSE_MS = 120;
// Plus c'est grand, plus l'alignement est lent : il dure environ cinq fois ce temps
const SNAP_EASE_MS = 260;
const SNAP_MIN = 0.1;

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
		pair: pair.map(({ name, src, url, width, height }) => ({ name, src, url, tall: height / width })),
	};
});

// En défilant vers le bas, chaque colonne laisse place à celle située 4 colonnes avant
// elle (soit 3 après, la bande bouclant sur 7) : deux dessins identiques ne se retrouvent
// jamais côte à côte. Au bout de 7 paires, une colonne les a toutes montrées et boucle ;
// la première paire est répétée à la fin pour que la boucle soit invisible.
const ROW_SHIFT = columns.length - 4;
const makeStacks = (shift, flip) => columns.map(({ ratio }, col) => Array.from({ length: columns.length + 1 }, (_, row) => {
	const tiles = columns[(col + row * shift) % columns.length].pair.map(({ tall, ...tile }) => ({ ...tile, row, share: ratio * tall }));
	return flip ? tiles.reverse() : tiles;
}).flat());
const stacks = makeStacks(ROW_SHIFT);
// Colonnes en sens inverse : décalage opposé, et dessins du haut et du bas intervertis,
// sans quoi deux dessins identiques finiraient par se croiser d'une colonne à l'autre
const reversedStacks = makeStacks(columns.length - ROW_SHIFT, true);
const isReversed = (index, isDesktop) => isDesktop && index % 2 === 1;
// Nombre d'images avant la boucle
const LOOP_TILES = columns.length * 2;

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
	// Ordinateur : flèche en v renversé au-dessus du texte. Écran tactile : flèche à droite.
	const arrow = (
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={isDesktop ? 2 : 3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d={isDesktop ? 'M4 16l8-8 8 8' : 'M3 12h17M13 5l7 7-7 7'} />
		</svg>
	);

	if (isDesktop) {
		return (
			<a className="gallery-tile" style={style} target="_blank" rel="noopener noreferrer" {...link}>
				{image}
				<span className="gallery-more" aria-hidden="true">{arrow}voir plus</span>
			</a>
		);
	}
	return (
		<div className="gallery-tile" style={style}>
			{image}
			<a className="gallery-more" aria-label={`Voir plus : ${name}`} {...link}>voir plus{arrow}</a>
		</div>
	);
}

export default function Gallery ({ state, onSlideEnd }) {
	// Ordinateur : on défile avec l'étoile. Écran tactile : directement au doigt.
	const isDesktop = useMediaQuery({ query: '(hover: hover) and (pointer: fine)' });
	const { copies, loop } = isDesktop ? DESKTOP_STRIPS : TOUCH_STRIPS;
	const galleryRef = useRef(null);
	const trackRef = useRef(null);
	const starRef = useRef(null);
	const shapeRef = useRef(null);
	const sparksRef = useRef(null);
	// Dans une ref : ces valeurs changent à chaque image, sans re-rendu.
	// width : largeur d'une copie de la bande ; span : course de l'étoile
	// y, targetY : position verticale et position demandée, en tours de boucle ;
	// wheelSign : -1 si la molette agit sur une colonne en sens inverse ;
	// snapFrom : image de départ du geste en cours, null une fois les colonnes alignées ;
	// tops : pour chaque colonne, positions des images par lesquelles elle passe pendant un tour ;
	// height : hauteur moyenne d'un tour, en pixels
	const motion = useRef({ offset: null, speed: 0, grabbed: false, lastX: 0, lastY: 0, lastTime: 0, y: 0, velocityY: 0, targetY: 0, speedY: 0, wheelSign: 1, lastWheel: 0, snapFrom: null, tops: [], height: 1, width: 1, span: 1, angle: 0, travel: 0, time: 0, held: 0, hovered: false, opacity: STAR_OPACITY, nextTwinkle: TWINKLE_MIN_MS });

	// useLayoutEffect et non useEffect : son nettoyage a lieu dès le retrait de la page.
	// Avec useEffect il est différé, et tick pouvait tourner une fois de trop sans la bande.
	useLayoutEffect(() => {
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const cruise = reduceMotion ? 0 : AUTO_SPEED;
		const m = motion.current;
		m.speed = cruise;
		let previous = performance.now();
		let frame;
		const stackElements = [...trackRef.current.querySelectorAll('.gallery-stack')];

		const measure = () => {
			m.tops = stackElements.map(({ children }) => {
				const start = children[0].getBoundingClientRect().top;
				// Ordinateur : toutes les images, pour que les colonnes s'alignent ensemble malgré
				// leurs hauteurs différentes. Écran tactile : le début et la fin suffisent.
				const steps = isDesktop ? Array.from({ length: LOOP_TILES + 1 }, (_, i) => i) : [0, LOOP_TILES];
				return steps.map((i) => children[i].getBoundingClientRect().top - start);
			});
			m.height = m.tops.reduce((sum, tops) => sum + tops[tops.length - 1], 0) / m.tops.length;
		};
		measure();
		const resizeObserver = new ResizeObserver(measure);
		resizeObserver.observe(trackRef.current);

		const tick = (now) => {
			const track = trackRef.current;
			const star = starRef.current;
			const shape = shapeRef.current;
			// Borné : pas de saut au retour sur un onglet resté en arrière-plan
			const dt = Math.min(Math.max(now - previous, 0), 50);
			previous = now;

			m.width = track.getBoundingClientRect().width / copies;
			const loopWidth = m.width * loop;
			// Au départ, l'étoile est au milieu de l'écran
			if (m.offset === null) m.offset = m.width / 2;

			if (!m.grabbed) {
				m.speed += (cruise - m.speed) * (1 - Math.exp(-dt / EASE_MS));
				m.offset += m.speed * dt;
			}
			m.offset = ((m.offset % loopWidth) + loopWidth) % loopWidth;
			track.style.transform = `translate3d(${-m.offset}px, 0, 0)`;

			if (!m.grabbed) {
				m.targetY += m.speedY * dt / m.height;
				m.speedY *= Math.exp(-dt / EASE_MS);
			}
			if (m.snapFrom !== null && now - m.lastWheel > SNAP_PAUSE_MS && Math.abs(m.speedY) < 0.05) {
				const position = m.targetY * LOOP_TILES;
				const moved = position - m.snapFrom;
				let image = m.snapFrom;
				if (moved > SNAP_MIN) image = Math.ceil(position - SNAP_MIN);
				if (moved < -SNAP_MIN) image = Math.floor(position + SNAP_MIN);
				Object.assign(m, { targetY: image / LOOP_TILES, speedY: 0, snapFrom: null });
			}
			if (reduceMotion) {
				m.y = m.targetY;
			} else if (isDesktop) {
				// Ressort amorti, sans rebond : la vitesse change toujours progressivement, donc
				// l'alignement démarre et s'arrête en douceur
				const stiffness = 1 / (m.snapFrom === null ? SNAP_EASE_MS : WHEEL_EASE_MS / 2);
				const gap = m.y - m.targetY;
				const push = (m.velocityY + stiffness * gap) * dt;
				const damping = Math.exp(-stiffness * dt);
				m.y = m.targetY + (gap + push) * damping;
				m.velocityY = (m.velocityY - stiffness * push) * damping;
			} else {
				m.y += (m.targetY - m.y) * (1 - Math.exp(-dt / WHEEL_EASE_MS));
			}
			// Les colonnes n'ont pas toutes la même largeur, donc pas la même hauteur : chacune
			// avance à sa vitesse, à peine différente, pour qu'elles bouclent toutes ensemble
			stackElements.forEach((stack, i) => {
				const y = isReversed(i, isDesktop) ? -m.y : m.y;
				const tops = m.tops[i];
				const position = (y - Math.floor(y)) * (tops.length - 1);
				const step = Math.min(Math.floor(position), tops.length - 2);
				const top = tops[step] + (tops[step + 1] - tops[step]) * (position - step);
				stack.style.transform = `translate3d(0, ${-top}px, 0)`;
			});

			frame = requestAnimationFrame(tick);
			// Pas d'étoile sur écran tactile
			if (!star) return;

			// Comme une barre de défilement, l'étoile va à l'inverse des images. Un tour
			// de bande = une traversée de l'écran, puis elle réapparaît de l'autre côté.
			m.span = track.parentElement.clientWidth - star.offsetWidth;
			const progress = (m.offset % m.width) / m.width;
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

		// Molette ou pavé tactile. Écouteur ajouté à la main : ceux de React sont passifs et
		// ne peuvent pas empêcher la page d'accueil, dessous, de défiler.
		const onWheel = (e) => {
			// Ctrl + molette, ou pincement : zoom du navigateur
			if (e.ctrlKey) return;
			e.preventDefault();
			const unit = [1, WHEEL_LINE_PX, window.innerHeight][e.deltaMode];
			// La colonne sous la souris suit la molette, ses voisines vont à l'opposé. Le choix
			// est gardé pendant tout le geste, même si une autre colonne passe sous la souris.
			const now = performance.now();
			const column = e.target.closest('.gallery-column');
			if (column && now - m.lastWheel > WHEEL_PAUSE_MS) {
				const index = stackElements.indexOf(column.firstElementChild);
				m.wheelSign = isReversed(index, isDesktop) ? -1 : 1;
			}
			m.lastWheel = now;
			if (isDesktop && m.snapFrom === null) m.snapFrom = Math.round(m.targetY * LOOP_TILES);
			m.speedY = 0;
			m.targetY += m.wheelSign * e.deltaY * unit / m.height;
		};
		const gallery = galleryRef.current;
		gallery.addEventListener('wheel', onWheel, { passive: false });

		tick(previous);
		return () => {
			cancelAnimationFrame(frame);
			resizeObserver.disconnect();
			gallery.removeEventListener('wheel', onWheel);
		};
	}, [isDesktop, copies, loop]);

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

	// Écran tactile : les images suivent le doigt, dans les deux sens, et gardent un peu d'élan. Pas de capture du
	// pointeur : elle empêcherait les appuis sur « voir plus ».
	const onTouchDown = (e) => {
		if (!e.isPrimary) return;
		Object.assign(motion.current, { grabbed: true, speed: 0, speedY: 0, targetY: motion.current.y, lastX: e.clientX, lastY: e.clientY, lastTime: performance.now() });
	};

	const onTouchMove = (e) => {
		const m = motion.current;
		if (!m.grabbed || !e.isPrimary) return;
		const now = performance.now();
		const delta = m.lastX - e.clientX;
		m.offset += delta;
		m.speed = 0.7 * m.speed + 0.3 * (delta / Math.max(now - m.lastTime, 1));
		m.lastX = e.clientX;
		const deltaY = m.lastY - e.clientY;
		m.targetY += deltaY / m.height;
		m.y = m.targetY;
		m.speedY = 0.7 * m.speedY + 0.3 * (deltaY / Math.max(now - m.lastTime, 1));
		m.lastY = e.clientY;
		m.lastTime = now;
	};

	const onTouchEnd = (e) => {
		const m = motion.current;
		if (!m.grabbed || !e.isPrimary) return;
		// Doigt immobile avant de lâcher : pas d'élan
		if (performance.now() - m.lastTime > 80) Object.assign(m, { speed: 0, speedY: 0 });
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
		// Les images accessibles au clavier sont celles du haut de la boucle
		Object.assign(motion.current, { y: 0, velocityY: 0, targetY: 0, speedY: 0, snapFrom: null });
	};

	const onKeyDown = (e) => {
		if (e.key === 'ArrowRight') motion.current.speed = KEY_SPEED;
		if (e.key === 'ArrowLeft') motion.current.speed = -KEY_SPEED;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			const m = motion.current;
			if (m.snapFrom === null) m.snapFrom = Math.round(m.targetY * LOOP_TILES);
			m.lastWheel = performance.now();
			m.speedY = e.key === 'ArrowDown' ? KEY_SPEED : -KEY_SPEED;
		}
	};

	return (
		<div
			ref={galleryRef}
			className={`gallery gallery-${state}`}
			onAnimationEnd={(e) => { if (e.target === e.currentTarget) onSlideEnd(); }}
		>
			{/* icon-chip : même halo au survol que les icônes, voir Card.css */}
			<div className="gallery-back icon-chip">
				<a href={HOME} aria-label="Retour">
					<BackArrow />
				</a>
			</div>
			<div ref={trackRef} className="gallery-track" style={haloColors} {...touchHandlers}>
				{Array.from({ length: copies }, (_, copy) => columns.map(({ ratio }, col) => (
					<div key={`${copy}-${col}`} className="gallery-column" style={{ '--ratio': ratio }}>
						<div className="gallery-stack">
							{(isReversed(copy * columns.length + col, isDesktop) ? reversedStacks : stacks)[col].map(({ row, ...tile }) => (
								<Tile key={`${row}-${tile.name}`} {...tile} isCopy={copy > 0 || row > 0} isDesktop={isDesktop} onFocus={showFocused} />
							))}
						</div>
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
