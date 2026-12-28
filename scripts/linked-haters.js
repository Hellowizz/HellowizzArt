// Après `yarn build` : crée build/linkedHaters/index.html, pour que l'adresse /linkedHaters
// existe vraiment sur le serveur, sans .htaccess. « noindex » la cache des moteurs de recherche
// tant que la page n'est pas annoncée : retirer cette ligne le jour venu.
const fs = require('fs');
const path = require('path');

const build = path.join(__dirname, '..', 'build');
const home = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
const page = home
	.replace(/<title>.*?<\/title>/, '<title>Linked Haters</title>')
	.replace('</head>', '<meta name="robots" content="noindex"/></head>');
if (!page.includes('<title>Linked Haters</title>') || !page.includes('noindex')) {
	throw new Error('index.html a changé de forme : page /linkedHaters non créée');
}
fs.mkdirSync(path.join(build, 'linkedHaters'), { recursive: true });
fs.writeFileSync(path.join(build, 'linkedHaters', 'index.html'), page);
console.log('Page /linkedHaters créée.');
