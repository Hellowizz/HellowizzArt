import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import App from './App';
import { isWebtoon, startNavigation } from './navigation.js';
import reportWebVitals from './reportWebVitals';

// Page du webtoon, pas encore annoncée : son lien est caché sur l'accueil (voir Card.js). Chargée à part, elle n'alourdit pas l'accueil. Voir aussi scripts/linked-haters.js.
const LinkedHaters = lazy(() => import('./LinkedHaters.js'));
startNavigation();
const isLinkedHaters = isWebtoon(window.location.pathname);

ReactDOM.render(
  <React.StrictMode>
    {isLinkedHaters ? <Suspense fallback={null}><LinkedHaters /></Suspense> : <App />}
  </React.StrictMode>,
  document.getElementById('root')
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
