import { useState } from 'react';
import './Button.css';
import './Contact.css';

export default function ContactForm({ onClose }) {
	const [message, setMessage] = useState('');
	const [website, setWebsite] = useState('');
	const [status, setStatus] = useState('idle'); // idle | sending | sent | error

	const send = async (e) => {
		e.preventDefault();
		if (!message.trim() || status === 'sending') return;
		setStatus('sending');
		try {
			const res = await fetch('/contact.php', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message, website }),
			});
			const data = await res.json();
			setStatus(res.ok && data.ok ? 'sent' : 'error');
		} catch (err) {
			setStatus('error');
		}
	};

	if (status === 'sent') {
		return (
			<div className="contact-form">
				<p className="contact-status contact-sent" role="status">Message envoyé, merci !</p>
				<button type="button" className="lh-button" onClick={onClose} autoFocus>Retour</button>
			</div>
		);
	}

	return (
		<form className="contact-form" onSubmit={send}>
			<textarea
				className="contact-textarea"
				aria-label="Votre message"
				placeholder="Votre message... (laissez votre e-mail si vous souhaitez une réponse)"
				maxLength={5000}
				value={message}
				onChange={(e) => setMessage(e.target.value)}
				autoFocus
			/>
			{/* Champ piège anti-robots, invisible pour les visiteurs */}
			<input
				className="contact-trap"
				type="text"
				name="website"
				tabIndex={-1}
				autoComplete="off"
				aria-hidden="true"
				value={website}
				onChange={(e) => setWebsite(e.target.value)}
			/>
			{status === 'error' && (
				<p className="contact-status" role="alert">L'envoi a échoué, réessayez dans un instant.</p>
			)}
			<div className="contact-actions">
				<button type="button" className="lh-button" onClick={onClose}>Annuler</button>
				<button type="submit" className="lh-button" disabled={!message.trim() || status === 'sending'}>
					{status === 'sending' ? 'Envoi...' : 'Envoyer'}
				</button>
			</div>
		</form>
	);
}
