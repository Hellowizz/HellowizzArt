import { useState, useEffect } from 'react';

// Tire une image au hasard, différente de l'image actuelle
const pickNextId = (currentId, length) => {
  const random = Math.floor(Math.random() * (length - 1));
  return random >= currentId ? random + 1 : random;
};

export default function DrawingSection({tabImgs, duration, isTablet, fullView}) {
  const [seconds, setSeconds] = useState(0);
  // 8 n'existe pas dans la liste desktop (6 images) : on y commence par la première, très légère
  const [currentImgId, setCurrentImgId] = useState(() => tabImgs.length > 8 ? 8 : 0);
  const [nextImgId, setNextImgId] = useState(() => pickNextId(currentImgId, tabImgs.length));
  const [timeAtTransition, setTimeAtTransition] = useState(0);
  const [imgIsInTransition, setImgIsInTransition] = useState(false);

  // Précharge uniquement l'image suivante : au moment du changement, elle est déjà
  // en cache, sans télécharger tout le diaporama dès l'arrivée sur le site.
  useEffect(() => {
    const img = new Image();
    img.src = tabImgs[nextImgId];
  }, [tabImgs, nextImgId]);

  // Si la liste change (ordinateur <-> tablette), les index restent dans ses limites
  useEffect(() => {
    setCurrentImgId((id) => Math.min(id, tabImgs.length - 1));
    setNextImgId((id) => Math.min(id, tabImgs.length - 1));
  }, [tabImgs]);

  useEffect(() => {
    let interval = null;

    if (seconds % duration === 0 &&  seconds !== 0) {
      setImgIsInTransition(true);
      setTimeAtTransition(seconds);
    }

    if (imgIsInTransition && seconds - timeAtTransition === 1) {
      setImgIsInTransition(false);
      setCurrentImgId(nextImgId);
      setNextImgId(pickNextId(nextImgId, tabImgs.length));
    }

    interval = setInterval(() => {
      setSeconds(seconds => seconds + 1);}, 1000);
    return () => clearInterval(interval);
  }, [seconds, nextImgId, timeAtTransition, imgIsInTransition, duration, isTablet, tabImgs]);

  return (
    <div className="drawings-container" style={{ background : 'center/cover no-repeat url("' + tabImgs[currentImgId] + '")', opacity : imgIsInTransition ? '0' : fullView ? '1' : '.3' }} />
  );
};
