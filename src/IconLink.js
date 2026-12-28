import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMediaQuery } from 'react-responsive';

// Icône cliquable dont le nom s'affiche sous la souris au survol
export default function IconLink ({ href, name, src, height, imgStyle }) {
	const [mouse, setMouse] = useState(null);
	// Nouvel onglet sur ordinateur seulement ; sur mobile, le lien s'ouvre normalement
	const isDesktop = useMediaQuery({ query: '(hover: hover) and (pointer: fine)' });
	const newTab = isDesktop ? { target: '_blank', rel: 'noopener' } : {};

	// Pas de nom au toucher : il resterait affiché après l'appui
	const followMouse = (e) => {
		if (e.pointerType === 'mouse') setMouse({ x: e.clientX, y: e.clientY });
	};

	return (
		<div className="icon-chip">
			<a href={href} {...newTab} onPointerEnter={followMouse} onPointerMove={followMouse} onPointerLeave={() => setMouse(null)}>
				<img alt={name} src={src} style={{ height, ...imgStyle }}/>
			</a>
			{/* Rendu dans body : le filtre de .card-icon fausserait la position fixe */}
			{mouse && createPortal(
				<span className="icon-name" aria-hidden="true" style={{ left: mouse.x, top: mouse.y }}>{name}</span>,
				document.body
			)}
		</div>
	);
}
