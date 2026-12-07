import { useEffect, useRef, useState } from 'react';

// Текст на выбранном языке, а если его нет — на русском
export const pick = (texts, lang) => texts[lang] || texts.ru;

const texts = {
  ru: { locale: 'ru-RU', title: 'Часто выбирают', from: 'от', more: 'Подробнее' },
  en: { locale: 'en-US', title: 'Popular rooms', from: 'from', more: 'More' },
  be: { locale: 'be-BY', title: 'Часта выбіраюць', from: 'ад', more: 'Падрабязней' },
};

const photo = 'aspect-[7/9] w-full rounded-lg bg-white/12 object-cover';
const MAX_FEATURED = 3;

// Карточки добавляются в панели администратора, вкладка «Номера»
export default function Rooms({ lang }) {
  const [rooms, setRooms] = useState([]);
  const ref = useRef(null);
  const t = texts[lang];
  const hasRooms = rooms.length > 0;

  useEffect(() => {
    fetch('/api/rooms')
      .then((res) => (res.ok ? res.json() : []))
      .then(setRooms)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (hasRooms && window.location.hash === '#rooms') {
      ref.current?.scrollIntoView();
    }
  }, [hasRooms]);

  if (!hasRooms) return null;

  return (
    <section ref={ref} className="bg-burgundy px-8 pt-16 pb-20 text-sand-light max-xl:px-5 max-xl:pt-10 max-xl:pb-12" id="rooms">
      <h2 className="mb-11 text-center text-title font-medium text-sand max-xl:mb-8 max-xl:text-title-sm">{t.title}</h2>
      <div className="mx-auto grid max-w-content grid-cols-3 gap-x-10 gap-y-14 max-xl:grid-cols-2 max-xl:gap-x-6 max-xl:gap-y-11 max-sm:max-w-[440px] max-sm:grid-cols-1">
        {rooms.slice(0, MAX_FEATURED).map((room) => (
          <a key={room.id} className="group flex flex-col items-start" href={`/rooms/${room.id}`}>
            {room.photoUrl ? (
              <img className={photo} src={room.photoUrl} alt={pick(room.title, lang)} loading="lazy" />
            ) : (
              <div className={photo} />
            )}
            <h3 className="mt-6 text-card-title font-semibold text-sand max-xl:text-card-title-sm">{pick(room.title, lang)}</h3>
            {pick(room.description, lang) && <p className="mt-3.5 line-clamp-4 text-body leading-[1.6] text-sand-text max-xl:text-body-sm">{pick(room.description, lang)}</p>}
            <p className="mt-auto pt-6 text-price font-semibold text-ivory max-xl:text-price-sm">
              {room.priceFrom && `${t.from} `}
              {room.price.toLocaleString(t.locale, { maximumFractionDigits: 2 })} BYN
            </p>
            <span className="mt-4 cursor-pointer rounded-full bg-olive px-7 py-[13px] text-button font-semibold text-white group-hover:bg-olive-hover">
              {t.more} <span aria-hidden="true">→</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
