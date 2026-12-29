import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Card.css';
import './LinkedHaters.css';
import ShiningTitle from './ShiningTitle.js';
import MouseStars from './MouseStars.js';
import Comments from './Comments.js';
import Arrow from './Arrow.js';
import White from './img/white.png';
import Transition from './img/transition.png';
import End from './img/fin.png';
import { countView, fetchEpisode, fetchEpisodes } from './clipizzu.js';
import { forgetProgress, loadProgress, loadRead, restoreProgress, saveIfRead, saveProgress } from './progress.js';

const PER_PAGE = 10;
// Pendant le défilement, la position est enregistrée au plus toutes les 200 ms
const SAVE_MS = 200;

// L'épisode lu (/linkedhaters/#01) ou la page de la liste (#episodes-2) est dans le hash, comme la galerie de l'accueil :
// le bouton retour du navigateur fonctionne, sans configuration du serveur
const episodeInUrl = () => {
	try {
		return decodeURIComponent(window.location.hash.slice(1));
	} catch (e) {
		return ''; // adresse mal formée
	}
};
const linkTo = (name) => `#${encodeURIComponent(name)}`;
const linkToPage = (page) => (page === 1 ? '#episodes' : `#episodes-${page}`);
// Page demandée par le hash, ou null si c'est un épisode
const pageOf = (hash) => {
	const match = /^(?:episodes(?:-(\d+))?)?$/.exec(hash);
	return match && Number(match[1] || 1);
};

// « 01 » devient « Épisode 1 » ; un autre nom est affiché tel quel
const titleOf = (name) => (/^\d+$/.test(name) ? `Épisode ${Number(name)}` : name);

const dateFormat = new Intl.DateTimeFormat('fr', { dateStyle: 'long' });
// « 2026-12-28 », saisie dans Clipizzu. Avec l'heure, elle est lue à l'heure locale : pas de décalage d'un jour.
const formatDate = (date) => dateFormat.format(new Date(`${date}T00:00`));

function HomeLink () {
	return (
		<a href="/" className="lh-back lh-home-link" aria-label="Accueil de Hellowizz" title="Accueil">
			{/* Pleine comme les icônes de l'accueil, avec l'étoile du site découpée dedans */}
			<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth=".8" strokeLinejoin="round" aria-hidden="true">
				<path d="M12 2L23 11.7H20.3V22H3.7V11.7H1zM12 7.2l1.7 4.9 4.9 1.7-4.9 1.7-1.7 4.9-1.7-4.9-4.9-1.7 4.9-1.7z" />
			</svg>
		</a>
	);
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
			<header className="lh-header">
				<ShiningTitle text="LINKED HATERS" />
			</header>
			{canResume && (
				<div className="lh-resume">
					<a className="lh-button" href={linkTo(saved.name)} onClick={onResume}>Reprendre la lecture <Arrow /></a>
				</div>
			)}
			{failed && <Message onRetry={retry}>Impossible de charger les épisodes.</Message>}
			{!failed && episodes === undefined && <Message>Chargement…</Message>}
			{episodes && episodes.length === 0 && <Message>Les premiers épisodes arrivent bientôt !</Message>}
			{pages > 0 && (
				<ul className="lh-episodes" ref={listRef}>
					{[...episodes].reverse().slice((current - 1) * PER_PAGE, current * PER_PAGE).map(({ name, date, cover }) => (
						<li key={name}>
							<a className="lh-episode" href={linkTo(name)}>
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
					{current > 1 && <a href={linkToPage(current - 1)} aria-label="Page précédente"><Arrow back /></a>}
					{Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
						<a key={n} href={linkToPage(n)} aria-label={`Page ${n}`} aria-current={n === current ? 'page' : undefined}>{n}</a>
					))}
					{current < pages && <a href={linkToPage(current + 1)} aria-label="Page suivante"><Arrow /></a>}
				</nav>
			)}
		</main>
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
		window.location.replace('#episodes');
	}, [episode, resume, name]);

	const index = episodes ? episodes.findIndex((e) => e.name === name) : -1;
	const previous = index > 0 ? episodes[index - 1] : null;
	const next = index >= 0 ? episodes[index + 1] : null;
	// Le retour mène à la page de la liste où se trouve l'épisode
	const list = linkToPage(index < 0 ? 1 : Math.floor((episodes.length - 1 - index) / PER_PAGE) + 1);

	return (
		<main className="lh-reader">
			<header className="lh-bar">
				<a href={list} className="lh-back" aria-label="Tous les épisodes"><Arrow back /></a>
				<h1>{titleOf(name)}</h1>
				<HomeLink />
			</header>
			{failed && <Message onRetry={retry}>Impossible de charger cet épisode.</Message>}
			{!failed && episode === undefined && <Message>Chargement…</Message>}
			{episode === null && <Message>Cet épisode n’existe pas, ou n’est pas encore sorti.</Message>}
			{episode && (
				<div className="lh-pages" ref={pagesRef}>
					{episode.pages.map(({ url, width, height }, i) => (
						// loading avant src : sinon certains navigateurs chargent tout d'un coup
						<img key={url} loading={i < 3 ? 'eager' : 'lazy'} src={url} width={width} height={height} alt={`${i + 1} sur ${episode.pages.length}`} />
					))}
				</div>
			)}
			{/* À la fin de chaque épisode ; le dégradé remplace le blanc si l'épisode finit sur du noir (réglé dans Clipizzu). En dehors des pages : la progression et « déjà lu » ne concernent que le dessin */}
			{episode && episode.pages.length > 0 && (
				<div className="lh-end">
					<img loading="lazy" src={episode.darkEnd ? Transition : White} width="800" height="1000" alt="" />
					<img loading="lazy" src={End} width="800" height="1003" alt="Pour plus d’actualités sur Linked Haters, n’hésitez pas à me suivre sur les réseaux sociaux ! Tous ces liens sont disponibles sur hellowizz.fr. Je suis surtout active en story Instagram !" />
				</div>
			)}
			{episode !== undefined && (
				<nav className={previous && next ? 'lh-nav lh-nav-full' : 'lh-nav'} aria-label="Autres épisodes">
					{previous && <a className="lh-button" href={linkTo(previous.name)} aria-label="Épisode précédent"><Arrow back /> <span>Précédent</span></a>}
					<a className="lh-button" href={list}>Tous les épisodes</a>
					{next && <a className="lh-button" href={linkTo(next.name)} aria-label="Épisode suivant"><span>Suivant</span> <Arrow /></a>}
				</nav>
			)}
			{episode && <Comments key={episode.name} episode={episode.name} />}
		</main>
	);
}

export default function LinkedHaters () {
	const [name, setName] = useState(episodeInUrl);
	const [resume, setResume] = useState(loadProgress);
	const resuming = useRef(false); // « Reprendre la lecture » vient d'être cliqué
	const { value: episodes, failed, retry } = useLoad(fetchEpisodes);
	const page = pageOf(name);
	const reading = page === null;

	useEffect(() => {
		// Sinon le navigateur remettrait sa propre position, calculée avant l'arrivée des images
		window.history.scrollRestoration = 'manual';
		const onHashChange = () => {
			setName(episodeInUrl());
			setResume(resuming.current ? loadProgress() : null);
			resuming.current = false;
		};
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	}, []);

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
