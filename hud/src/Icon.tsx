const paths = {
    coin: '<circle cx="12" cy="12" r="10" fill="#ffc83d"/><circle cx="12" cy="12" r="6" fill="none" stroke="#b97a00" stroke-width="2"/>',
    box: '<path fill="#f2a33a" d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path fill="none" stroke="#8a5200" stroke-width="1.5" d="M3 7l9 4 9-4M12 11v10"/>',
    star: '<path fill="#ffd233" d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.5 5.8 21l1.4-7L2 9.3l7-.8z"/>',
    x: '<path stroke="#ff4d5e" stroke-width="5" stroke-linecap="round" d="M5 5l14 14M19 5L5 19"/>',
    mask: '<path fill="#fff" d="M2 9q10-4 20 0-1 8-6 8-2 0-4-3-2 3-4 3-5 0-6-8z"/><circle cx="7.5" cy="11.5" r="2" fill="#14213d"/><circle cx="16.5" cy="11.5" r="2" fill="#14213d"/>',
    note: '<path fill="#fff" d="M13 3h3q1 4 5 5v3q-3 0-5-2v7a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3z"/>',
    user: '<circle cx="12" cy="7" r="5" fill="#fff"/><path fill="#fff" d="M3 22q0-9 9-9t9 9z"/>',
    gift: '<path fill="#fff" d="M3 8h18v4H3zM5 13h14v8H5z"/><path fill="none" stroke="#fff" stroke-width="2" d="M12 8C6 8 6 2 9 3s3 5 3 5 0-4 3-5 3 5-3 5"/>',
    sound: '<path fill="#fff" d="M3 9h4l6-5v16l-6-5H3z"/><path fill="none" stroke="#fff" stroke-width="2" d="M16 8q4 4 0 8"/>',
    loop: '<path fill="none" stroke="#fff" stroke-width="3" d="M5 10a7 7 0 0 1 13-2M19 14a7 7 0 0 1-13 2"/><path fill="#fff" d="M21 3v8h-8zM3 21v-8h8z"/>'
};
export type IconName = keyof typeof paths;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="hi" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: paths[name] }} />
);
