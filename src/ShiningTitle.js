import './ShiningTitle.css';

export default function ShiningTitle ({ text = 'HELLOWIZZ', as: Tag = 'div', id }) {
	return (
		<Tag className="title" id={id}>
			{/* Un halo par couleur, voir ShiningTitle.css */}
			{[1, 2, 3, 4, 5].map((id) => (
				<span key={id} className="title-glow" data-text={text} aria-hidden="true" />
			))}
			{text}
		</Tag>
	)
}
