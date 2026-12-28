// Où en est le lecteur, gardé dans son navigateur seulement : dernier épisode lu, image en
// haut de l'écran et part de cette image déjà passée. Pas de pixels : la position reste
// juste si la largeur change entre deux visites.
const KEY = 'linkedHaters.lecture';

export const loadProgress = () => {
	try {
		const saved = JSON.parse(localStorage.getItem(KEY));
		return saved && typeof saved.name === 'string' && Number.isInteger(saved.image) && Number.isFinite(saved.part) ? saved : null;
	} catch (e) {
		return null; // stockage bloqué ou contenu illisible
	}
};

// Enregistre la position et la renvoie
export const saveProgress = (name, images) => {
	const boxes = Array.from(images, (image) => image.getBoundingClientRect());
	const below = boxes.findIndex((box) => box.top > 0);
	const image = Math.max(0, (below === -1 ? boxes.length : below) - 1);
	const progress = { name, image, part: boxes[image].height ? -boxes[image].top / boxes[image].height : 0 };
	try {
		localStorage.setItem(KEY, JSON.stringify(progress));
	} catch (e) { /* stockage bloqué ou plein : la lecture continue */ }
	return progress;
};

export const forgetProgress = () => {
	try {
		localStorage.removeItem(KEY);
	} catch (e) { /* rien à oublier */ }
};

// Les images ont leur hauteur définitive avant d'être chargées : on peut y aller tout de suite
export const restoreProgress = ({ image, part }, images) => {
	// Pas encore commencé : tout en haut, sans que la barre cache le début
	if (image === 0 && part <= 0) {
		window.scrollTo(0, 0);
		return;
	}
	const box = images[Math.min(image, images.length - 1)].getBoundingClientRect();
	window.scrollTo(0, window.pageYOffset + box.top + part * box.height);
};

// Épisodes lus jusqu'au bout, gardés eux aussi dans le navigateur du lecteur : ['01', '02']
const READ_KEY = 'linkedHaters.lus';

export const loadRead = () => {
	try {
		const names = JSON.parse(localStorage.getItem(READ_KEY));
		return Array.isArray(names) ? names : [];
	} catch (e) {
		return []; // stockage bloqué ou contenu illisible
	}
};

// Lu : au moins la moitié de la dernière image est passée à l'écran
export const saveIfRead = (name, images) => {
	const last = images[images.length - 1].getBoundingClientRect();
	if (last.top + last.height / 2 > window.innerHeight) return;
	const names = loadRead();
	if (names.includes(name)) return;
	try {
		localStorage.setItem(READ_KEY, JSON.stringify([...names, name]));
	} catch (e) { /* stockage bloqué ou plein */ }
};
