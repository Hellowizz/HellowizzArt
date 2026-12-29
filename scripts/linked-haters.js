// Après `yarn build` : crée sur le serveur les adresses gérées par src/navigation.js.
// - build/nosceoscenm/index.html : la galerie, même page que l'accueil.
// - build/linkedhaters/index.html : le webtoon. « noindex » la cache des moteurs de recherche
//   tant que la page n'est pas annoncée : retirer cette ligne le jour venu.
// - build/linkedhaters/.htaccess : /linkedhaters/05 ouvre cette même page. Il ne concerne que
//   ce dossier, le reste de l'hébergement n'est pas touché.
const fs = require('fs');
const path = require('path');

const build = path.join(__dirname, '..', 'build');
const home = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
const page = home
	.replace(/<title>.*?<\/title>/, '<title>Linked Haters</title>')
	.replace('</head>', '<meta name="robots" content="noindex"/></head>');
if (!page.includes('<title>Linked Haters</title>') || !page.includes('noindex')) {
	throw new Error('index.html a changé de forme : page /linkedhaters non créée');
}
fs.mkdirSync(path.join(build, 'linkedhaters'), { recursive: true });
fs.writeFileSync(path.join(build, 'linkedhaters', 'index.html'), page);
fs.writeFileSync(path.join(build, 'linkedhaters', '.htaccess'), `RewriteEngine On
RewriteBase /linkedhaters/
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ index.html [L]
`);

fs.mkdirSync(path.join(build, 'nosceoscenm'), { recursive: true });
fs.writeFileSync(path.join(build, 'nosceoscenm', 'index.html'), home);
console.log('Pages /linkedhaters et /nosceoscenm créées.');
