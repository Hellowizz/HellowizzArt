import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Comments.css';
import Arrow from './Arrow.js';
import ShiningTitle from './ShiningTitle.js';
import { editComment, fetchComments, postComment } from './clipizzu.js';

// Gardés dans le navigateur du lecteur : son pseudo, son e-mail s'il en donne un, et un identifiant tiré au hasard qui
// sert seulement à limiter le nombre de commentaires par personne
const PSEUDO_KEY = 'linkedHaters.pseudo';
const EMAIL_KEY = 'linkedHaters.email';
const VISITOR_KEY = 'linkedHaters.visiteur';

const read = (key) => {
	try {
		return localStorage.getItem(key);
	} catch (e) {
		return null; // stockage bloqué
	}
};
const write = (key, value) => {
	try {
		localStorage.setItem(key, value);
	} catch (e) { /* stockage bloqué : à retaper la prochaine fois */ }
};

let visitor = null;
const getVisitor = () => {
	if (visitor === null) visitor = read(VISITOR_KEY);
	if (visitor === null || !/^[0-9a-f]{32}$/.test(visitor)) {
		visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
		write(VISITOR_KEY, visitor);
	}
	return visitor;
};

// Le temps de voir l'animation du bouton, même si la réponse arrive tout de suite
const MIN_SENDING_MS = 1000;
const withAnimation = async (sending) => {
	const [answer] = await Promise.all([sending, new Promise((resolve) => setTimeout(resolve, MIN_SENDING_MS))]);
	return answer;
};

const dateFormat = new Intl.DateTimeFormat('fr', { dateStyle: 'long' });

// Pendant l'envoi, se remplit de blanc avec une étoile qui tourne, voir Comments.css
function SendButton ({ sending, children }) {
	return (
		<button type="submit" className="lh-button lh-send" disabled={sending} aria-label={sending ? 'Envoi en cours' : undefined}>
			<span className="lh-send-text">{children}</span>
			<span className="lh-send-star" />
		</button>
	);
}

function Form ({ episode, onSent }) {
	const [pseudo, setPseudo] = useState(() => read(PSEUDO_KEY) || '');
	// Le pseudo du premier commentaire reste le même tant que le navigateur le garde
	const [locked, setLocked] = useState(pseudo !== '');
	const [email, setEmail] = useState(() => read(EMAIL_KEY) || '');
	const [body, setBody] = useState('');
	const [website, setWebsite] = useState('');
	const [state, setState] = useState({ sending: false, error: null });

	const submit = async (e) => {
		e.preventDefault();
		if (state.sending) return;
		setState({ sending: true, error: null });
		// Choisi entre-temps dans un autre onglet : c'est celui-là qui compte
		const name = read(PSEUDO_KEY) || pseudo;
		setPseudo(name);
		try {
			const comment = await withAnimation(postComment(episode, { pseudo: name, email, body, website, visitor: getVisitor() }));
			if (comment) {
				write(PSEUDO_KEY, comment.pseudo);
				setPseudo(comment.pseudo);
				setLocked(true);
			}
			write(EMAIL_KEY, email.trim());
			setBody('');
			if (comment) await onSent(comment);
			setState({ sending: false, error: null });
		} catch (error) {
			// Pseudo gardé mais réservé depuis : il faut pouvoir en choisir un autre
			if (error.code === 'reserved_pseudo') {
				write(PSEUDO_KEY, '');
				setLocked(false);
			}
			setState({ sending: false, error: error.message });
		}
	};

	return (
		<form className="lh-form" onSubmit={submit}>
			<label htmlFor="lh-pseudo">Pseudo</label>
			<input id="lh-pseudo" value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={30} autoComplete="nickname" required readOnly={locked} aria-describedby={locked ? undefined : 'lh-pseudo-help'} />
			{!locked && <p id="lh-pseudo-help" className="lh-form-help">Choisis-le bien : tu le garderas pour tous tes commentaires.</p>}
			<label htmlFor="lh-email">E-mail (facultatif)</label>
			<input id="lh-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} autoComplete="email" aria-describedby="lh-email-help" />
			<p id="lh-email-help" className="lh-form-help">Pour recevoir un mail si Hellowizz te répond. Jamais affiché, et effacé après l’envoi ou au bout de six mois.</p>
			<label htmlFor="lh-body">Commentaire</label>
			<textarea id="lh-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} rows={4} required />
			{/* Piège à robots : invisible, donc toujours vide pour une vraie personne */}
			<div className="lh-trap" aria-hidden="true">
				<input name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
			</div>
			{state.error && <p className="lh-form-error" role="alert">{state.error}</p>}
			<div className="lh-form-end">
				<span>Ton pseudo et ton message seront publics. 3 commentaires maximum par épisode.</span>
				<SendButton sending={state.sending}>Envoyer</SendButton>
			</div>
		</form>
	);
}

// Étoile qui tourne à côté du nom de Hellowizz, voir Comments.css
function StarBadge () {
	return (
		<span className="lh-badge" role="img" aria-label="Compte officiel" title="Compte officiel">
			<span className="lh-badge-star" />
		</span>
	);
}

// Le texte d'un commentaire, devenu modifiable
function EditForm ({ body: initial, onSave, onClose }) {
	const [body, setBody] = useState(initial);
	const [state, setState] = useState({ sending: false, error: null });
	const field = useRef(null);

	// Avant l'affichage : ce qu'on tape juste après le clic arrive bien dans le champ
	useLayoutEffect(() => {
		field.current.focus();
		field.current.setSelectionRange(initial.length, initial.length);
	}, [initial]);

	const submit = async (e) => {
		e.preventDefault();
		if (state.sending) return;
		setState({ sending: true, error: null });
		try {
			await withAnimation(onSave(body));
			onClose();
		} catch (error) {
			setState({ sending: false, error: error.message });
		}
	};

	return (
		<form className="lh-form lh-edit" onSubmit={submit} onKeyDown={(e) => { if (e.key === 'Escape' && !state.sending) onClose(); }}>
			<textarea ref={field} aria-label="Modifier ton commentaire" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} rows={4} required />
			{state.error && <p className="lh-form-error" role="alert">{state.error}</p>}
			<div className="lh-edit-end">
				<button type="button" className="lh-button" onClick={onClose} disabled={state.sending}>Annuler</button>
				<SendButton sending={state.sending}>Enregistrer</SendButton>
			</div>
		</form>
	);
}

// onEdit : enregistre un nouveau texte ; absent si le commentaire n'est pas modifiable
function Comment ({ comment: { pseudo, body, isAuthor, createdAt, replies }, onEdit }) {
	const [editing, setEditing] = useState(false);
	return (
		<li>
			<div className="lh-comment-side">
				<span className="lh-comment-date">{dateFormat.format(createdAt * 1000)}</span>
				{onEdit && !editing && <button type="button" className="lh-button lh-button-small" onClick={() => setEditing(true)}>Modifier</button>}
			</div>
			<p className="lh-comment-head">
				<strong>{pseudo}</strong>
				{isAuthor && <StarBadge />}
			</p>
			{editing
				? <EditForm body={body} onSave={onEdit} onClose={() => setEditing(false)} />
				: <p className="lh-comment-body">{body}</p>}
			{replies.length > 0 && (
				<ul className="lh-replies">
					{replies.map((reply) => <Comment key={reply.id} comment={reply} />)}
				</ul>
			)}
		</li>
	);
}

// 1 … 4 5 6 … 12 : la première page, la dernière et les voisines
const pageNumbers = (current, pages) => Array.from({ length: pages }, (_, i) => i + 1)
	.filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1);

function Pagination ({ current, pages, onChange }) {
	const numbers = pageNumbers(current, pages);
	return (
		<nav className="lh-pagination" aria-label="Pages de commentaires">
			{current > 1 && <button type="button" onClick={() => onChange(current - 1)} aria-label="Page précédente"><Arrow back /></button>}
			{numbers.map((n, i) => (
				<Fragment key={n}>
					{i > 0 && n - numbers[i - 1] > 1 && <span aria-hidden="true">…</span>}
					<button type="button" onClick={() => onChange(n)} aria-label={`Page ${n}`} aria-current={n === current ? 'page' : undefined}>{n}</button>
				</Fragment>
			))}
			{current < pages && <button type="button" onClick={() => onChange(current + 1)} aria-label="Page suivante"><Arrow /></button>}
		</nav>
	);
}

export default function Comments ({ episode }) {
	const [page, setPage] = useState(null);
	const [failed, setFailed] = useState(false);
	// Clés des commentaires écrits depuis l'ouverture de la page, jamais enregistrées :
	// après un rechargement, on ne peut plus les modifier
	const [editKeys, setEditKeys] = useState({});
	const sectionRef = useRef(null);
	const request = useRef(0); // seule la dernière demande compte

	const load = useCallback(async (number) => {
		request.current += 1;
		const mine = request.current;
		try {
			const value = await fetchComments(episode, number);
			if (mine !== request.current) return false;
			setPage(value);
			setFailed(false);
			return true;
		} catch (e) {
			if (mine === request.current) setFailed(true);
			return false;
		}
	}, [episode]);

	useEffect(() => {
		load(1);
		return () => { request.current += 1; };
	}, [load]);

	// Change de page, puis remonte au début de la liste
	const show = async (number, smooth = false) => {
		if (!await load(number)) return;
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		sectionRef.current.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'auto' });
	};

	const onSent = ({ id, editKey }) => {
		setEditKeys((keys) => ({ ...keys, [id]: editKey }));
		return show(1, true);
	};

	const edit = async (id, text) => {
		const body = await editComment(episode, id, editKeys[id], text);
		setPage((shown) => ({ ...shown, comments: shown.comments.map((c) => (c.id === id ? { ...c, body } : c)) }));
	};

	return (
		<section className="lh-comments" aria-labelledby="lh-comments-title" ref={sectionRef}>
			<ShiningTitle as="h2" id="lh-comments-title" text="Commentaires" />
			{failed && <p role="alert">Impossible de charger les commentaires.</p>}
			{page && (
				<>
					{page.comments.length === 0 && page.open && (
						<p className="lh-no-comment">
							Sois la première personne à commenter&nbsp;!{'\u00a0'}
							<span className="lh-badge" aria-hidden="true"><span className="lh-badge-star" /></span>
						</p>
					)}
					{page.comments.length > 0 && (
						<ul>
							{page.comments.map((comment) => (
								<Comment key={comment.id} comment={comment} onEdit={editKeys[comment.id] ? (text) => edit(comment.id, text) : undefined} />
							))}
						</ul>
					)}
					{page.pages > 1 && <Pagination current={page.page} pages={page.pages} onChange={show} />}
					{/* Un nouveau commentaire arrive en tête de la première page */}
					{page.open ? <Form episode={episode} onSent={onSent} /> : <p>Les commentaires sont fermés.</p>}
				</>
			)}
		</section>
	);
}
