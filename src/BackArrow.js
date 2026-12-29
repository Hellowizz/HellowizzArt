// Flèche de retour dodue, aux côtés bombés comme ceux de l'étoile de la galerie. La même sur
// la page Nosceoscenm et dans les épisodes de Linked Haters : forme et taille se changent ici.
const SIZE = 34;

export default function BackArrow () {
	return (
		<svg width={SIZE} height={SIZE} viewBox="0 0 68 68" fill="currentColor" aria-hidden="true">
			<path d="M5 34C5 29 17 12 27 7.5C32 5.3 37.5 8 38 13C38.1 16 38.6 19.3 42 19.4C46 19.5 50 18.4 54 19.4C60.3 21.3 62 27 62 34C62 41 60.3 46.7 54 48.6C50 49.6 46 48.5 42 48.6C38.6 48.7 38.1 52 38 55C37.5 60 32 62.7 27 60.5C17 56 5 39 5 34Z" />
		</svg>
	);
}
