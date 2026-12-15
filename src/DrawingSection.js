import { useState, useEffect } from 'react';

export default function DrawingSection({tabImgs, duration, isTablet}) {
  const [seconds, setSeconds] = useState(0);
  // 8 n'existe pas dans la liste desktop (6 images) : on borne l'index initial
  const [currentImgId, setCurrentImgId] = useState(() => Math.min(8, tabImgs.length - 1));
  const [timeAtTransition, setTimeAtTransition] = useState(0);
  const [imgIsInTransition, setImgIsInTransition] = useState(false);

  // Précharge toutes les images : au moment du changement, elles sont déjà en cache
  // et ne se téléchargent/décodent plus pendant le fondu.
  useEffect(() => {
    tabImgs.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [tabImgs]);

  useEffect(() => {
    let interval = null;

    if (seconds % duration === 0 &&  seconds !== 0) {
      setImgIsInTransition(true);
      setTimeAtTransition(seconds);
    }

    if (imgIsInTransition && seconds - timeAtTransition === 1) {
      setImgIsInTransition(false);
    	let random = Math.floor(Math.random() * tabImgs.length);
    	if (random === currentImgId) { random = Math.floor(Math.random() * tabImgs.length);}
      setCurrentImgId(random);
    }

    interval = setInterval(() => {
      setSeconds(seconds => seconds + 1);}, 1000);
    return () => clearInterval(interval);
  }, [seconds, currentImgId, timeAtTransition, imgIsInTransition, duration, isTablet, tabImgs]);

  return (
    <div className="drawings-container" style={{ background : 'center/cover no-repeat url("' + tabImgs[currentImgId] + '")', opacity : imgIsInTransition ? '0' : '.3' }} />
  );
};
