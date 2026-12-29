// Épisodes publiés dans Clipizzu, lisibles sans mot de passe.
// En local, `yarn start` lit aussi ceux de la prod. Pour lire un Clipizzu local :
// REACT_APP_CLIPIZZU=http://localhost:8000 yarn start
const PROD = 'https://clipizzu.hellowizz.fr';
const BASE = (process.env.NODE_ENV === 'development' && process.env.REACT_APP_CLIPIZZU) || PROD;
// Données de prod lues en local : rien n'est envoyé, pour que les essais ne comptent pas
// de vues et ne publient pas de commentaires sur le vrai site
const READ_ONLY = process.env.NODE_ENV === 'development' && BASE === PROD;
const WEBTOON = `${BASE}/api/public/webtoon`;

const getJson = async (url) => {
	const response = await fetch(url);
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Clipizzu a répondu ${response.status}`);
	return response.json();
};

// Les images sont données sans l'adresse du site
const withBase = (image) => image && { ...image, url: BASE + image.url };

// [{ name, date: 'AAAA-MM-JJ' | null, cover: { url, width, height } | null }], dans l'ordre de lecture
export const fetchEpisodes = async () => {
	const { episodes } = await getJson(WEBTOON);
	return episodes.map((episode) => ({ ...episode, cover: withBase(episode.cover) }));
};

// Un épisode et ses pages, ou null s'il n'existe pas ou n'est pas publié
export const fetchEpisode = async (name) => {
	const episode = await getJson(`${WEBTOON}/${encodeURIComponent(name)}`);
	return episode && { ...episode, pages: episode.pages.map(withBase) };
};

// Compte un affichage à chaque ouverture de l'épisode, rechargements compris.
// Un échec ne doit jamais gêner la lecture.
export const countView = (name) => {
	if (READ_ONLY) return;
	fetch(`${WEBTOON}/${encodeURIComponent(name)}/views`, { method: 'POST', keepalive: true }).catch(() => {});
};

const commentsUrl = (name) => `${WEBTOON}/${encodeURIComponent(name)}/comments`;

// { open, comments: [{ id, pseudo, body, isAuthor, createdAt, replies }], page, pages }, 10 par page,
// du plus récent au plus ancien
export const fetchComments = async (name, number) => {
	const page = await getJson(`${commentsUrl(name)}?page=${number}`);
	if (!page) throw new Error('Épisode introuvable');
	return page;
};

// En cas de refus, le message de l'erreur est à montrer
const send = async (url, data) => {
	if (READ_ONLY) throw new Error('Envoi désactivé en local : ce sont les données de la prod.');
	let response;
	try {
		// Envoyé comme du texte simple : le navigateur n'a pas à demander d'autorisation avant
		response = await fetch(url, { method: 'POST', body: JSON.stringify(data) });
	} catch (e) {
		throw new Error('Envoi impossible. Vérifie ta connexion internet.');
	}
	const answer = await response.json().catch(() => null);
	if (!response.ok || !answer) {
		const error = new Error((answer && answer.message) || 'Envoi impossible. Réessaie plus tard.');
		error.code = answer && answer.error;
		throw error;
	}
	return answer;
};

// Renvoie le commentaire créé, avec la clé editKey qui permet de le modifier
export const postComment = async (name, comment) => (await send(commentsUrl(name), comment)).comment;

// Renvoie le texte enregistré
export const editComment = async (name, id, key, body) => (await send(`${commentsUrl(name)}/${id}`, { key, body })).body;
