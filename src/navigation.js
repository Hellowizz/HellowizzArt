import { useEffect, useState } from 'react';

// Adresses du site, sans # :
//   /                       accueil
//   /nosceoscenm            galerie des personnages
//   /linkedhaters           liste des épisodes, /linkedhaters/page/2 pour les pages suivantes
//   /linkedhaters/05        un épisode
// En ligne, chacune doit exister sur le serveur : voir scripts/linked-haters.js.
export const HOME = '/';
export const GALLERY = '/nosceoscenm';
export const WEBTOON = '/linkedhaters';

export const INSTAGRAM = 'https://www.instagram.com/hellowizzu/';
// Story épinglée sur Linked Haters
export const INSTAGRAM_STORY = 'https://www.instagram.com/stories/highlights/17858283723138097/';

export const isWebtoon = (path) => /^\/linkedhaters(\/|$)/i.test(path);
export const isGallery = (path) => /^\/nosceoscenm\/?$/i.test(path);

export const episodePath = (name) => `${WEBTOON}/${encodeURIComponent(name)}`;
export const listPath = (page) => (page === 1 ? WEBTOON : `${WEBTOON}/page/${page}`);

// { page } pour la liste, { name } pour un épisode
export const parseWebtoon = (path) => {
	const rest = path.replace(/^\/linkedhaters\/?/i, '').replace(/\/$/, '');
	const list = /^(?:page\/(\d+))?$/.exec(rest);
	if (list) return { page: Number(list[1] || 1), name: null };
	try {
		return { page: null, name: decodeURIComponent(rest) };
	} catch (e) {
		return { page: 1, name: null }; // adresse mal formée
	}
};

// Les anciennes adresses en # (#nosceoscenm, #05, #episodes-2), déjà partagées ou en favori
const fromHash = (path, hash) => {
	if (!isWebtoon(path)) {
		if (hash === '#nosceoscenm') return GALLERY;
		return hash === '#accueil' ? HOME : null;
	}
	const list = /^#episodes(?:-(\d+))?$/.exec(hash);
	if (list) return listPath(Number(list[1] || 1));
	try {
		return hash.length > 1 ? episodePath(decodeURIComponent(hash.slice(1))) : null;
	} catch (e) {
		return WEBTOON;
	}
};

// Remplace une ancienne adresse par la nouvelle, et retire le / final ajouté par le serveur
export const cleanUrl = () => {
	const { pathname, search, hash } = window.location;
	const path = fromHash(pathname, hash) || pathname.replace(/\/+$/, '') || HOME;
	if (path !== pathname || hash) window.history.replaceState(null, '', path + search);
};

const listeners = new Set();
const notify = () => {
	cleanUrl();
	listeners.forEach((listener) => listener(window.location.pathname));
};

export const replacePath = (path) => {
	window.history.replaceState(null, '', path);
	notify();
};

// Un clic sur un lien vers la même partie du site change de page sans tout recharger. Entre
// l'accueil et Linked Haters, chargés à part (voir index.js), le navigateur suit le lien.
const onClick = (e) => {
	if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	const link = e.target.closest('a[href]');
	if (!link || link.target || link.origin !== window.location.origin) return;
	if (isWebtoon(link.pathname) !== isWebtoon(window.location.pathname)) return;
	e.preventDefault();
	if (link.pathname === window.location.pathname) return;
	window.history.pushState(null, '', link.pathname);
	notify();
};

// Appelé une fois, au démarrage
export const startNavigation = () => {
	cleanUrl();
	document.addEventListener('click', onClick);
	window.addEventListener('popstate', notify); // boutons précédent et suivant du navigateur
};

// Appelle onChange(chemin) à chaque changement de page
export const useNavigation = (onChange) => {
	const [listener] = useState(() => onChange);
	useEffect(() => {
		listeners.add(listener);
		return () => { listeners.delete(listener); };
	}, [listener]);
};
