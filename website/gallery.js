const $ = (id) => document.getElementById(id);
const viewer = $('viewer'), all = [];
let current = 0;

for (const group of window.GALLERY) {
  const section = document.createElement('section');
  section.id = group.id;
  section.innerHTML = `<h2>${group.title}</h2><ul class="${group.wall}"></ul>`;
  const list = section.querySelector('ul');
  for (const item of group.items) {
    const index = all.push({ ...item, title: group.title, wall: group.wall }) - 1;
    const li = document.createElement('li'), a = document.createElement('a'), img = document.createElement('img'), tag = document.createElement('span');
    a.href = item.src;
    Object.assign(img, { src: item.src, alt: '', width: item.w, height: item.h, loading: index < 15 ? 'eager' : 'lazy', decoding: 'async' });
    tag.textContent = item.label;
    a.append(img, tag);
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); show(index); viewer.showModal();
    });
    li.append(a); list.append(li);
  }
  $('wall').append(section);
  const link = document.createElement('a');
  link.href = `#${group.id}`; link.textContent = group.title;
  $('nav').append(link);
}

function show(i) {
  current = (i + all.length) % all.length;
  const item = all[current], img = $('picture');
  Object.assign(img, { src: item.src, alt: item.label, width: item.w, height: item.h, className: item.wall });
  $('caption').textContent = `${item.label}. ${item.title}, picture ${current + 1} of ${all.length}`;
}

$('prev').onclick = () => show(current - 1);
$('next').onclick = () => show(current + 1);
$('close').onclick = () => viewer.close();
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});
