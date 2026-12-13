const crawler = new WebCrawler({ accent: 'cyan', speed: 1, scan: 1 });
crawler.start();
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pill = $('#pill'), play = $('#play'), badge = $('#status');
const sync = () => { play.textContent = crawler.run ? 'Pause' : 'Play'; badge.textContent = crawler.run ? 'CRAWLER // ACTIVE' : 'CRAWLER // PAUSED'; };
sync();
$('#toggle').onclick = () => pill.classList.toggle('c');
play.onclick = () => { crawler.run ? crawler.pause() : crawler.start({ force: true }); sync(); };
$$('[data-speed]').forEach(b => b.onclick = () => { crawler.setConfig({ speed: +b.dataset.speed }); $$('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); });
$('#scan').oninput = e => crawler.setConfig({ scan: +e.target.value });
$$('[data-accent]').forEach(b => b.onclick = () => {
  crawler.setConfig({ accent: b.dataset.accent }); document.documentElement.style.setProperty('--accent', b.dataset.hex);
});
