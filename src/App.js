import { useEffect, useState } from 'react';
import './App.css';

/* IMPORTS */
import { useMediaQuery } from 'react-responsive'

/* IMPORTS */
import Card from './Card.js';
import BackGround from './DrawingSection.js';
import MouseStars from './MouseStars.js';
import EyeButton from './EyeButton.js';
import Gallery from './Gallery.js';

/* IMAGES PHONE */
import img1 from './img/water.webp';
import img2 from './img/charlie.webp';
import img3 from './img/cely.webp';
import img4 from './img/ykus.webp';
import img5 from './img/fire.webp';
import img6 from './img/kinui.webp';
import img7 from './img/xith.webp';
import img8 from './img/no.webp';
import img9 from './img/link.webp';
import img10 from './img/Adora.webp';
import img11 from './img/pikiro.webp';
import img12 from './img/eillon.webp';
import img13 from './img/faelin.webp';
import img14 from './img/arlechiney.webp';
import img15 from './img/loNathTome1.webp';

/* IMAGES DESKTOP */
import imgD1 from './img/kuraikinui.webp';
import imgD2 from './img/shinilo.webp';
import imgD3 from './img/kinuiCard.webp';
import imgD4 from './img/LHCard.webp';
import imgD5 from './img/lorelaïm.webp';
import imgD6 from './img/unKurai.webp';


const tabOfImgsPhone = [img1, img2, img3, img4, img5, img6, img7, img8, img9, img10, img11, img12, img13, img14, img15];

const tabOfImgsDesktop = [imgD1, imgD2, imgD3, imgD4, imgD5, imgD6];

// Page Nosceoscenm, affichée quand l'adresse se termine par ce hash : le bouton
// retour du navigateur fonctionne, sans configuration du serveur
const GALLERY_HASH = '#nosceoscenm';
// Lien de retour de la galerie. Une fois à l'accueil, il ne sert plus : on le retire de l'adresse.
const HOME_HASH = '#accueil';
const cleanUrl = () => {
	if (window.location.hash === HOME_HASH) window.history.replaceState(null, '', window.location.pathname + window.location.search);
};

function App() {
	// closed | opening | open | closing. L'accueil n'est retiré que dans l'état open :
	// il reste visible dessous pendant que la page glisse. Pas de glissement si on
	// arrive directement sur la page par son adresse.
	const [gallery, setGallery] = useState(window.location.hash === GALLERY_HASH ? 'open' : 'closed');
	const isTablet = useMediaQuery({ maxDeviceWidth: 1024 });
	const [contactOpen, setContactOpen] = useState(false);
	const [drawingOnly, setDrawingOnly] = useState(false);

	useEffect(() => {
		cleanUrl();
		const onHashChange = () => {
			if (window.location.hash === GALLERY_HASH) {
				setGallery((state) => (state === 'open' ? state : 'opening'));
			} else {
				setGallery((state) => (state === 'closed' ? state : 'closing'));
				cleanUrl();
			}
		};
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	}, []);

	return (
		<div className="App">
			{gallery !== 'open' && (
				<>
					<Card hidden={drawingOnly} contactOpen={contactOpen} onContactOpen={() => setContactOpen(true)} onContactClose={() => setContactOpen(false)} />
					<BackGround tabImgs={isTablet ? tabOfImgsPhone : tabOfImgsDesktop} duration={6} isTablet={isTablet} fullView={drawingOnly} />
					{!contactOpen && <EyeButton active={drawingOnly} onChange={setDrawingOnly} />}
				</>
			)}
			{gallery !== 'closed' && <Gallery state={gallery} onSlideEnd={() => setGallery(gallery === 'closing' ? 'closed' : 'open')} />}
			{(gallery !== 'closed' || (!contactOpen && !drawingOnly)) && <MouseStars />}
		</div>
	);
}

export default App;
