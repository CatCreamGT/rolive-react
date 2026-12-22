/* Location: ui/src/Favorites.jsx */
import { useRef } from 'react';
import { Icon } from './Icon';
import { GameCard } from './pages';

export function Favorites({ games, favorites, toggle, openGames }) {
  const rail = useRef(null);
  const scroll = (dir) => rail.current.scrollBy({ left: dir * 480, behavior: 'smooth' });
  return (
    <section className="fav">
      <div className="sec-h">
        <div className="sec-l"><h2>Game favorit</h2><span className="tag">Sering dimainkan</span></div>
        <div className="arrows">
          <button className="arr" id="prev" aria-label="Sebelumnya" onClick={() => scroll(-1)}><Icon id="chev" /></button>
          <button className="arr" id="next" aria-label="Berikutnya" onClick={() => scroll(1)}><Icon id="chev" /></button>
        </div>
      </div>
      <div className="gcards" id="gcards" ref={rail}>
        {games.filter((g) => favorites.includes(g.id)).map((g) => <GameCard key={g.id} game={g} favorite toggle={toggle} />)}
        <button className="gcard gadd" onClick={openGames}><Icon id="spark" /><strong>Tambah favorit</strong><small>Pilih dari daftar game</small></button>
      </div>
    </section>
  );
}
