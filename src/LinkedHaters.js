import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Card.css';
import './Button.css';
import './LinkedHaters.css';
import './ShiningTitle.css';
import MouseStars from './MouseStars.js';
import Comments from './Comments.js';
import Arrow from './Arrow.js';
import BackArrow from './BackArrow.js';
import White from './img/white.png';
import Transition from './img/transition.png';
import Instagram from './img/icons/instagram.svg';
import Logo from './img/LHLogo.svg';
import Banner from './img/LinkedHatersBann.webp';
import { countView, fetchEpisode, fetchEpisodes } from './clipizzu.js';
import { useNewTab } from './IconLink.js';
import { HOME, INSTAGRAM_STORY, episodePath, listPath, parseWebtoon, replacePath, useNavigation } from './navigation.js';
import { forgetProgress, loadProgress, loadRead, restoreProgress, saveIfRead, saveProgress } from './progress.js';

const PER_PAGE = 10;
// Pendant le défilement, la position est enregistrée au plus toutes les 200 ms
const SAVE_MS = 200;

// « 01 » devient « Épisode 1 » ; un autre nom est affiché tel quel
const titleOf = (name) => (/^\d+$/.test(name) ? `Épisode ${Number(name)}` : name);

const dateFormat = new Intl.DateTimeFormat('fr', { dateStyle: 'long' });
// « 2026-12-28 », saisie dans Clipizzu. Avec l'heure, elle est lue à l'heure locale : pas de décalage d'un jour.
const formatDate = (date) => dateFormat.format(new Date(`${date}T00:00`));

// Pleine comme les icônes de l'accueil, avec l'étoile du site découpée dedans
const HomeIcon = () => (
	<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth=".8" strokeLinejoin="round" aria-hidden="true">
		<path d="M12 2L23 11.7H20.3V22H3.7V11.7H1zM12 7.2l1.7 4.9 4.9 1.7-4.9 1.7-1.7 4.9-1.7-4.9-4.9-1.7 4.9-1.7z" />
	</svg>
);

function HomeLink () {
	return <a href={HOME} className="lh-back lh-home-link" aria-label="Accueil de Hellowizz" title="Accueil"><HomeIcon /></a>;
}

function Message ({ children, onRetry }) {
	return (
		<div className="lh-message" role="status">
			<p>{children}</p>
			{onRetry && <button type="button" className="lh-button" onClick={onRetry}>Réessayer</button>}
		</div>
	);
}

// Charge des données : value vaut undefined pendant le chargement
const useLoad = (load) => {
	const [state, setState] = useState({ value: undefined, failed: false });
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let current = true; // faux dès qu'on demande autre chose
		setState({ value: undefined, failed: false });
		load().then(
			(value) => { if (current) setState({ value, failed: false }); },
			() => { if (current) setState({ value: undefined, failed: true }); },
		);
		return () => { current = false; };
	}, [load, attempt]);

	return { ...state, retry: () => setAttempt((n) => n + 1) };
};

// Le logo, avec les mêmes halos de couleur que les titres du site : un calque par couleur
// (.title-glow, voir ShiningTitle.css), dont la lueur suit la forme du dessin
function ShiningLogo () {
	return (
		<div className="lh-logo">
			{[1, 2, 3, 4, 5].map((id) => <img key={id} className="title-glow" src={Logo} alt="" aria-hidden="true" />)}
			<img src={Logo} alt="Linked Haters" />
		</div>
	);
}

// Bannière de la liste, fixée en haut de l'écran : elle rétrécit pendant le début du défilement,
// jusqu'à ne garder que le titre, puis les épisodes passent dessous.
// Le dessin est affiché deux fois, exactement au même endroit : derrière les épisodes, où il se
// fond dans le noir, et devant, pour les cacher quand ils arrivent au titre.
// Pour rester fluide, le défilement ne change que des transform et des opacity : tout le reste
// (hauteurs, masques, dégradés) obligerait le navigateur à redessiner la bannière à chaque image.
function Header () {
	const headerRef = useRef(null);
	const titleRef = useRef(null);
	const backRef = useRef(null);
	const frontRef = useRef(null);
	const fadeRef = useRef(null);
	const blackRef = useRef(null);

	useLayoutEffect(() => {
		const header = headerRef.current;
		const images = [backRef.current, frontRef.current].map((banner) => banner.querySelector('img'));
		let full; // hauteur de la bannière entière
		let bar; // et une fois rétrécie
		let titleScale;
		let titleLift;

		const update = () => {
			const distance = full - bar;
			const progress = distance > 0 ? Math.min(Math.max(window.scrollY / distance, 0), 1) : 1;
			const ratio = 1 - progress * (1 - bar / full); // hauteur actuelle / hauteur entière
			// Le dessin remonte un peu, pour laisser les regards dans la bannière rétrécie
			images.forEach((image) => { image.style.transform = `translate3d(0, ${-.2 * full * progress}px, 0)`; });
			// Le dégradé s'aplatit, et le noir qui le suit remonte avec lui
			fadeRef.current.style.transform = `scale3d(1, ${ratio}, 1)`;
			blackRef.current.style.transform = `translate3d(0, ${1.4 * full * (ratio - 1)}px, 0)`;
			titleRef.current.style.transform = `translateY(${-titleLift * progress}px) scale(${1 - (1 - titleScale) * progress})`;
			// Utile seulement quand les épisodes arrivent au titre, à la fin du rétrécissement
			frontRef.current.style.opacity = Math.max(0, (progress - .7) / .3);
			// Ce qui est caché dessous (« Reprendre la lecture », épisodes) ne doit pas être cliquable
			frontRef.current.style.pointerEvents = progress > .7 ? 'auto' : 'none';
		};
		const measure = () => {
			const style = getComputedStyle(header);
			full = header.offsetHeight;
			bar = parseFloat(style.minHeight);
			titleScale = parseFloat(style.getPropertyValue('--logo-small')) / titleRef.current.offsetHeight;
			titleLift = parseFloat(style.getPropertyValue('--logo-lift'));
			update();
		};
		measure();
		window.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', measure);
		// La hauteur change aussi avec le bouton « Reprendre la lecture »
		const observer = new ResizeObserver(measure);
		observer.observe(header);
		return () => {
			window.removeEventListener('scroll', update);
			window.removeEventListener('resize', measure);
			observer.disconnect();
		};
	}, []);

	return (
		<>
			<div className="lh-banner lh-banner-back" aria-hidden="true" ref={backRef}>
				<img src={Banner} alt="" />
				<div className="lh-banner-fade" ref={fadeRef} />
				<div className="lh-banner-black" ref={blackRef} />
			</div>
			<div className="lh-banner lh-banner-front" aria-hidden="true" ref={frontRef}>
				<img src={Banner} alt="" />
				<div className="lh-banner-fade" />
			</div>
			<header className="lh-header" ref={headerRef}>
				<div className="lh-header-title" ref={titleRef}><ShiningLogo /></div>
			</header>
		</>
	);
}

// Une ligne par épisode, du plus récent au plus ancien, comme sur Webtoon
// Coche posée sur la vignette d'un épisode lu
function ReadMark () {
	return (
		<svg className="lh-read-mark" viewBox="0 0 24 24" role="img" aria-label="Déjà lu">
			<circle cx="12" cy="12" r="12" fill="white" />
			<path d="M6.5 12.5l3.8 3.8 7.2-8" fill="none" stroke="black" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

function EpisodeList ({ episodes, failed, retry, page, onResume }) {
	const [saved] = useState(loadProgress);
	const [read] = useState(loadRead);
	// Caché si l'épisode commencé n'est plus publié
	const canResume = saved !== null && !failed && (episodes === undefined || episodes.some((e) => e.name === saved.name));
	const listRef = useRef(null);
	const shownPage = useRef(null);
	const pages = episodes ? Math.ceil(episodes.length / PER_PAGE) : 0;
	const current = Math.min(Math.max(page, 1), Math.max(pages, 1));

	// Au retour d'un épisode : haut de la page. En changeant de page : haut de la liste.
	useEffect(() => {
		if (shownPage.current === null) window.scrollTo(0, 0);
		else if (shownPage.current !== current && listRef.current) listRef.current.scrollIntoView();
		shownPage.current = current;
	}, [current]);

	return (
		<main className={canResume ? 'lh-home lh-home-resume' : 'lh-home'}>
			<HomeLink />
			<Header />
			{canResume && (
				<div className="lh-resume">
					<a className="lh-button" href={episodePath(saved.name)} onClick={onResume}>Reprendre la lecture <Arrow /></a>
				</div>
			)}
			{failed && <Message onRetry={retry}>Impossible de charger les épisodes.</Message>}
			{!failed && episodes === undefined && <Message>Chargement…</Message>}
			{episodes && episodes.length === 0 && <Message>Les premiers épisodes arrivent bientôt !</Message>}
			{pages > 0 && (
				<ul className="lh-episodes" ref={listRef}>
					{[...episodes].reverse().slice((current - 1) * PER_PAGE, current * PER_PAGE).map(({ name, date, cover }) => (
						<li key={name}>
							<a className="lh-episode" href={episodePath(name)}>
								<span className={read.includes(name) ? 'lh-cover lh-cover-read' : 'lh-cover'}>
									{cover && <img src={cover.url} alt="" />}
									{read.includes(name) && <ReadMark />}
								</span>
								<span className="lh-episode-title">{titleOf(name)}</span>
								{date && <span className="lh-episode-date">{formatDate(date)}</span>}
							</a>
						</li>
					))}
				</ul>
			)}
			{pages > 1 && (
				<nav className="lh-pagination" aria-label="Pages">
					{current > 1 && <a href={listPath(current - 1)} aria-label="Page précédente"><Arrow back /></a>}
					{Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
						<a key={n} href={listPath(n)} aria-label={`Page ${n}`} aria-current={n === current ? 'page' : undefined}>{n}</a>
					))}
					{current < pages && <a href={listPath(current + 1)} aria-label="Page suivante"><Arrow /></a>}
				</nav>
			)}
		</main>
	);
}

// Fond gris et quatre étoiles qui tournent, à la place d'une image qui tarde
const Loader = () => <div className="lh-loader" aria-hidden="true"><span /><span /><span /><span /></div>;

// Image d'un épisode. Les étoiles sont dessous : l'image les recouvre en arrivant.
function Page ({ alt, src, ...props }) {
	const [done, setDone] = useState(false); // chargée, ou en échec : le texte alternatif s'affiche

	return (
		// --image : prolonge le bas du dessin sous l'image suivante, voir LinkedHaters.css
		<div className="lh-page" style={done ? { '--image': `url("${src}")` } : undefined}>
			{!done && <Loader />}
			{/* src en dernier : avant loading, certains navigateurs chargeraient tout d'un coup */}
			<img alt={alt} {...props} onLoad={() => setDone(true)} onError={() => setDone(true)} src={src} />
		</div>
	);
}

// Message à la fin de tous les épisodes. Les icônes sont blanches sur blanc : c'est leur halo
// coloré qui les dessine, voir LinkedHaters.css.
function EndMessage () {
	const newTab = useNewTab();

	return (
		<div className="lh-end-message">
			<div>
				<p>Pour plus d’actualités sur <em>Linked Haters</em>, n’hésitez pas à me suivre sur les réseaux sociaux&nbsp;!</p>
				<p className="lh-end-small">tous les liens sont disponibles sur la page d’accueil</p>
				<a href={HOME} className="lh-end-icon" aria-label="Accueil de Hellowizz"><HomeIcon /></a>
			</div>
			<div>
				{/* Chaque icône reste sur la même ligne que le dernier mot */}
				<p className="lh-end-medium">
					Je suis surtout active en{' '}
					<span className="lh-end-last">
						<strong>story Instagram&nbsp;!</strong>
						<a href={INSTAGRAM_STORY} {...newTab} className="lh-end-icon" aria-label="Story Instagram de Hellowizz"><img src={Instagram} alt="" /></a>
					</span>
				</p>
			</div>
			<div>
				<p className="lh-end-medium">
					N’hésitez pas à <strong>partager</strong> et <strong>commenter</strong>, c’est ce qui me motive à{' '}
					<span className="lh-end-last">
						continuer&nbsp;!
						{/* La même étoile que l'invitation à commenter, voir Comments.css */}
						<span className="lh-badge" aria-hidden="true"><span className="lh-badge-star" /></span>
					</span>
				</p>
			</div>
		</div>
	);
}

// resume : position à retrouver, en rechargeant la page ou avec « Reprendre la lecture ».
// Sinon, l'épisode commence au début.
function Reader ({ name, episodes, resume }) {
	const pagesRef = useRef(null);
	const load = useCallback(() => fetchEpisode(name), [name]);
	const { value: episode, failed, retry } = useLoad(load);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, [name]);

	useEffect(() => {
		if (episode) countView(episode.name);
	}, [episode]);

	useLayoutEffect(() => {
		if (!episode || episode.pages.length === 0) return undefined;
		const images = pagesRef.current.children;
		if (resume && resume.name === episode.name) restoreProgress(resume, images);

		let timer = null;
		let last = null;
		let width = window.innerWidth;
		const save = () => {
			clearTimeout(timer);
			timer = null;
			last = saveProgress(episode.name, images);
			saveIfRead(episode.name, images);
		};
		const onScroll = () => {
			if (timer === null) timer = setTimeout(save, SAVE_MS);
		};
		// Téléphone tourné ou fenêtre élargie : les images changent de taille, on reste au même
		// endroit. Une hauteur qui change seule, c'est la barre d'adresse du téléphone.
		const onResize = () => {
			if (window.innerWidth === width) return;
			width = window.innerWidth;
			restoreProgress(last, images);
		};
		save();
		window.addEventListener('resize', onResize);
		window.addEventListener('scroll', onScroll, { passive: true });
		// Fermeture ou rechargement : ne pas perdre les derniers instants
		window.addEventListener('pagehide', save);
		return () => {
			clearTimeout(timer);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('pagehide', save);
		};
	}, [episode, resume]);

	// L'épisode en cours de lecture a été retiré : revenir à la liste
	useEffect(() => {
		if (episode !== null || !resume || resume.name !== name) return;
		forgetProgress();
		replacePath(listPath(1));
	}, [episode, resume, name]);

	const index = episodes ? episodes.findIndex((e) => e.name === name) : -1;
	const previous = index > 0 ? episodes[index - 1] : null;
	const next = index >= 0 ? episodes[index + 1] : null;
	// Le retour mène à la page de la liste où se trouve l'épisode
	const list = listPath(index < 0 ? 1 : Math.floor((episodes.length - 1 - index) / PER_PAGE) + 1);

	return (
		<main className="lh-reader">
			<header className="lh-bar">
				<a href={list} className="lh-back" aria-label="Tous les épisodes"><BackArrow /></a>
				<h1>{titleOf(name)}</h1>
				<HomeLink />
			</header>
			{failed && <Message onRetry={retry}>Impossible de charger cet épisode.</Message>}
			{!failed && episode === undefined && <Message>Chargement…</Message>}
			{episode === null && <Message>Cet épisode n’existe pas, ou n’est pas encore sorti.</Message>}
			{/* TEMPORAIRE : exemple d'image en chargement, pour régler son apparence. Seulement en local. */}
			{process.env.NODE_ENV === 'development' && episode && (
				<div className="lh-pages"><div className="lh-page" style={{ aspectRatio: '800 / 500' }}><Loader /></div></div>
			)}
			{episode && (
				<div className="lh-pages" ref={pagesRef}>
					{episode.pages.map(({ url, width, height }, i) => (
						<Page key={url} loading={i < 3 ? 'eager' : 'lazy'} src={url} width={width} height={height} alt={`${i + 1} sur ${episode.pages.length}`} />
					))}
				</div>
			)}
			{/* À la fin de chaque épisode ; le dégradé remplace le blanc si l'épisode finit sur du noir (réglé dans Clipizzu). En dehors des pages : la progression et « déjà lu » ne concernent que le dessin */}
			{episode && episode.pages.length > 0 && (
				<div className="lh-end">
					<Page loading="lazy" src={episode.darkEnd ? Transition : White} width="800" height="1000" alt="" />
					<EndMessage />
				</div>
			)}
			{episode !== undefined && (
				<nav className={previous && next ? 'lh-nav lh-nav-full' : 'lh-nav'} aria-label="Autres épisodes">
					{previous && <a className="lh-button" href={episodePath(previous.name)} aria-label="Épisode précédent"><Arrow back /> <span>Précédent</span></a>}
					<a className="lh-button" href={list}>Tous les épisodes</a>
					{next && <a className="lh-button" href={episodePath(next.name)} aria-label="Épisode suivant"><span>Suivant</span> <Arrow /></a>}
				</nav>
			)}
			{episode && <Comments key={episode.name} episode={episode.name} />}
		</main>
	);
}

export default function LinkedHaters () {
	const [{ name, page }, setPlace] = useState(() => parseWebtoon(window.location.pathname));
	const [resume, setResume] = useState(loadProgress);
	const resuming = useRef(false); // « Reprendre la lecture » vient d'être cliqué
	const { value: episodes, failed, retry } = useLoad(fetchEpisodes);
	const reading = page === null;

	useEffect(() => {
		// Sinon le navigateur remettrait sa propre position, calculée avant l'arrivée des images
		window.history.scrollRestoration = 'manual';
	}, []);

	useNavigation((path) => {
		setResume(resuming.current ? loadProgress() : null);
		resuming.current = false;
		setPlace(parseWebtoon(path));
	});

	const onResume = (e) => {
		// Ouvert dans un nouvel onglet : cette page-ci ne change pas
		resuming.current = !(e.metaKey || e.ctrlKey || e.shiftKey);
	};

	useEffect(() => {
		document.title = reading ? `${titleOf(name)} - Linked Haters` : 'Linked Haters';
	}, [name, reading]);

	return (
		<div className="lh">
			{reading ? <Reader name={name} episodes={episodes} resume={resume} /> : <EpisodeList episodes={episodes} failed={failed} retry={retry} page={page} onResume={onResume} />}
			<MouseStars />
		</div>
	);
}
