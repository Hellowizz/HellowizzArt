import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Card.css';
import './Contact.css';
import ShiningTitle from './ShiningTitle.js';
import ContactForm from './ContactForm.js';
import IconLink from './IconLink.js';

/* IMPORTS */
import { useMediaQuery } from 'react-responsive'

/* IMAGES */
import Instagram from './img/icons/instagram.svg';
import Webtoon from './img/icons/webtoon.svg';
import MangaDraft from './img/icons/mangadraft.svg';
import Youtube from './img/icons/youtube.svg';
import Tiktok from './img/icons/tiktok.svg';
import Toyhouse from './img/icons/toyhouse.svg';
import Lemoon from './img/icons/lemoon.svg';

// Titre de section, entouré de trois étoiles de chaque côté (voir Card.css)
function SectionTitle ({ children }) {
	return (
		<div className="card-follow">
			<div className="text-follow">{children}</div>
		</div>
	);
}

// Durée du fondu de sortie, identique à celle de panel-out dans Card.css
const FADE_MS = 300;

export default function Card ({ contactOpen, onContactOpen, onContactClose }) {
	const isMobile = useMediaQuery({ maxDeviceWidth: 580 });

	const [leaving, setLeaving] = useState(false);
	const titleRef = useRef(null);
	const titleTop = useRef(null);
	const timer = useRef(null);

	useEffect(() => () => clearTimeout(timer.current), []);

	// Fait sortir le contenu actuel en fondu, puis affiche l'autre
	const switchTo = (change) => {
		if (leaving) return;
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		setLeaving(true);
		timer.current = setTimeout(() => {
			titleTop.current = reduceMotion ? null : titleRef.current.getBoundingClientRect().top;
			setLeaving(false);
			change();
		}, reduceMotion ? 0 : FADE_MS);
	};

	// Le contenu est centré et change de hauteur : le titre glisse vers sa nouvelle place
	useLayoutEffect(() => {
		if (titleTop.current === null) return;
		const delta = titleTop.current - titleRef.current.getBoundingClientRect().top;
		titleTop.current = null;
		titleRef.current.animate(
			[{ transform: `translateY(${delta}px)` }, { transform: 'none' }],
			{ duration: 400, easing: 'ease-out' }
		);
	}, [contactOpen]);

	const panelClass = `card-panel${leaving ? ' card-panel-leaving' : ''}`;

	return (
		<div className="card-container">
			<div ref={titleRef}><ShiningTitle /></div>

			{contactOpen ? (
				<div key="contact" className={panelClass}>
					<ContactForm onClose={() => switchTo(onContactClose)} />
				</div>
			) : (
			<div key="links" className={panelClass}>
			<div>
				<button type="button" className="contact-button" onClick={() => switchTo(onContactOpen)}>contactez-moi</button>
			</div>

			<SectionTitle>Lire mon webtoon sur</SectionTitle>

			<div className="card-icon">
				<IconLink name="webtoon" href="https://www.webtoons.com/fr/challenge/linked-haters/list?title_no=461285" src={Webtoon} height={isMobile ? '25px' : '33px'} />
				<IconLink name="mangadraft" href="https://www.mangadraft.com/user/hellowizz" src={MangaDraft} height={isMobile ? '15px' : '30px'} />
				<IconLink name="lemoon" href="https://lemoon.io/series/1685466737-linked-haters" src={Lemoon} height={isMobile ? '15px' : '30px'} />
			</div>

			<SectionTitle>Réseaux sociaux</SectionTitle>

			<div className="card-icon">
				<IconLink name="instagram" href="https://www.instagram.com/hellowizzu/" src={Instagram} height={isMobile ? '25px' : '40px'} />
				<IconLink name="bluesky" href="https://bsky.app/profile/hellowizz.bsky.social" src={'https://upload.wikimedia.org/wikipedia/commons/7/7a/Bluesky_Logo.svg'} height={isMobile ? '25px' : '40px'} imgStyle={{ filter: 'brightness(0) invert(1)' }} />
				<IconLink name="youtube" href="https://www.youtube.com/channel/UCRhNX3kNMwxG5glSF5iAvLQ" src={Youtube} height={isMobile ? '19px' : '34px'} />
				<IconLink name="tiktok" href="https://www.tiktok.com/@hellowizzu" src={Tiktok} height={isMobile ? '25px' : '40px'} />
			</div>

			<SectionTitle>Références</SectionTitle>

			<div className="card-icon">
				<IconLink name="toyhouse" href="https://toyhou.se/Hellowizz/characters/folder:all" src={Toyhouse} height={isMobile ? '25px' : '40px'} />
			</div>

			<div style={{ margin: '20px' }}/>
			</div>
			)}

		</div>
	)
}
