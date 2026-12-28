import { useEffect } from 'react';
import './EyeButton.css';

// Œil en bas à droite : masque l'interface pour voir les dessins en plein écran
export default function EyeButton ({ active, onChange }) {
	// Échap ramène aussi le site
	useEffect(() => {
		if (!active) return undefined;
		const onKeyDown = (e) => {
			if (e.key === 'Escape') onChange(false);
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [active, onChange]);

	return (
		<button
			type="button"
			className={`eye-button${active ? ' eye-button-full' : ''}`}
			aria-label={active ? 'Réafficher le site' : 'Voir les dessins en plein écran'}
			onClick={() => onChange(!active)}
		>
			{!active && (
				<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
					<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
					<circle cx="12" cy="12" r="3.2" />
				</svg>
			)}
		</button>
	);
}
