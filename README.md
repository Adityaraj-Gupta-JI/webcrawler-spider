# WebCrawler project
Open `index.html` (works from file://, no build, no deps).
Reuse in any project: copy `webcrawler/webcrawler.bundle.js`, then
`const c = new WebCrawler({accent:'cyan'}); c.start();` — API: start(), pause(), setConfig({speed,accent,scan,mode}), destroy().
Mark elements the spider should ignore with `data-crawler-ignore`. `mode:'cursor-steer'` is the v2 hook.
Rebuild bundle: `cat webcrawler/text-index.js webcrawler/webcrawler.js > webcrawler/webcrawler.bundle.js`
