export default function Arrow ({ back }) {
	return (
		<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d={back ? 'M20.5 12H4M11 4.5L3.5 12l7.5 7.5' : 'M3.5 12H20M13 4.5l7.5 7.5-7.5 7.5'} />
		</svg>
	);
}
