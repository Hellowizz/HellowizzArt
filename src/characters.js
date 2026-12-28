/* Fiches de personnages de la page Nosceoscenm (versions webp des PNG du même dossier) */
import faelin from './img/CharaSheet/faelin.webp';
import heidi from './img/CharaSheet/heidi.webp';
import isidore from './img/CharaSheet/isidore.webp';
import kadure from './img/CharaSheet/kadure.webp';
import lorelaim from './img/CharaSheet/lorelaim.webp';
import mineveille from './img/CharaSheet/mineveille.webp';
import oorion from './img/CharaSheet/oorion.webp';
import peche from './img/CharaSheet/peche.webp';
import pokori from './img/CharaSheet/pokori.webp';
import shinichi from './img/CharaSheet/shinichi.webp';
import staesin from './img/CharaSheet/staesin.webp';
import unkinuito from './img/CharaSheet/unkinuito.webp';
import unkurai from './img/CharaSheet/unkurai.webp';
import ykus from './img/CharaSheet/ykus.webp';

// L'ordre de la liste est celui de la page : deux par deux, en haut puis en bas de chaque colonne.
// url : page Toyhouse du personnage (facultatif : sans lien, pas de « voir plus »).
// width et height : dimensions de l'image, pour calculer la mise en page avant son chargement
const characters = [
	{ name: 'Faelin', src: faelin, width: 867, height: 1406, url: 'https://toyhou.se/3853855.faelin' },
	{ name: 'Heidi', src: heidi, width: 1100, height: 1490, url: 'https://toyhou.se/3853883.heidi' },
	{ name: 'Isidore', src: isidore, width: 1082, height: 1672, url: 'https://toyhou.se/12742379.isidore' },
	{ name: 'Kadure', src: kadure, width: 1100, height: 1693, url: 'https://toyhou.se/6239253.kadure' },
	{ name: 'Lorelaïm', src: lorelaim, width: 800, height: 1080, url: 'https://toyhou.se/4837263.lorela-m' },
	{ name: 'Mineveille', src: mineveille, width: 1100, height: 1393, url: 'https://toyhou.se/3853984.mineveille' },
	{ name: 'Oorion', src: oorion, width: 1100, height: 1536, url: 'https://toyhou.se/3854419.o-orion' },
	{ name: 'Pêche', src: peche, width: 1022, height: 1523, url: 'https://toyhou.se/3854463.p-che' },
	{ name: 'Shinichi', src: shinichi, width: 1100, height: 1434, url: 'https://toyhou.se/3854717.shinichi' },
	{ name: 'Pokori', src: pokori, width: 1100, height: 1480, url: 'https://toyhou.se/3854636.pokori' },
	{ name: 'Staesin', src: staesin, width: 1100, height: 1681, url: 'https://toyhou.se/3854758.staesin' },
	{ name: 'Unkinuito', src: unkinuito, width: 932, height: 1155, url: 'https://toyhou.se/3854847.un-kinuito' },
	{ name: 'Unkurai', src: unkurai, width: 1100, height: 1664, url: 'https://toyhou.se/3854908.un-kurai' },
	{ name: 'Ykus', src: ykus, width: 988, height: 1529, url: 'https://toyhou.se/3854954.ykus' },
];

// Charge les images dès le survol ou l'appui sur l'icône, pour qu'elles soient
// si possible déjà là quand la page glisse
export const preloadCharacters = () => characters.forEach(({ src }) => {
	new Image().src = src;
});

export default characters;
