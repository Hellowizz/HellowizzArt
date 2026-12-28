import './ShiningTitle.css';

const TITLE = 'HELLOWIZZ';

export default function ShiningTitle () {
	return (
		<div className="title">
			{/* Un halo par couleur, voir ShiningTitle.css */}
			{[1, 2, 3, 4, 5].map((id) => (
				<span key={id} className="title-glow" data-text={TITLE} aria-hidden="true" />
			))}
			{TITLE}
		</div>
	)
}
