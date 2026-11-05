# The Lucky Draw

A lucky-draw tool for parties, raffles and team events. It runs entirely in the browser: no backend, no accounts, works offline once loaded.

Participants appear as glowing dots that are pulled into a 3D plasma sphere; when it slows down, the winners fly out to the centre with confetti. The interface is available in **English** and **Vietnamese**.

## Features

- **Plasma sphere** drawn on a 2D canvas, with lightning between dots while spinning (drag to rotate it).
- **Prizes as tabs**: name, total slots, winners per spin and the gift. Add, remove and reorder prizes freely.
- **Special prize**: tick one prize as special. It has its own spin time (10 s by default) and ends with an energy-overload finale: the sphere charges up, overloads with lightning, then bursts. No screen shake.
- **Fair rules**: random picks use `crypto.getRandomValues`. By default nobody can win twice in the whole program; each prize has an *Allow repeat winners* exception.
- **Participant list** you can paste from Excel (one name per line), or generate a sample list of any size.
- **Results** per prize, remove a single result, export to **CSV**.
- Synthesized sound (background groove, spin ticks, win chime) with no audio files; fullscreen; keyboard shortcuts (**Space/Enter** start, stop, continue; **Esc**).
- The result opens automatically once the sphere stops and the winners' dots reach the centre.
- Winners are only recorded when announced, so reloading mid-spin never loses a slot. Everything is auto-saved in the browser (`localStorage`).
- Built-in **user guide** (EN/VN).

## Run it

Requires Node.js 16 or newer.

```bash
npm install
npm run serve     # dev server with hot reload
npm run build     # production build in dist/ (open dist/index.html directly, or host it anywhere)
```

Deploying to Netlify works out of the box (`netlify.toml`).

## Customise

- Default title, subtitle and sample names: `src/config/defaults.js`.
- Colours and design tokens: `src/assets/style/main.scss` (`--accent*`), and the dot palette in `src/helper/dots.js`.
- Translations: `src/helper/i18n.js` and the guide text in `src/helper/guide.js`.

## Project layout

```
src/
  App.vue              main screen and draw lifecycle
  components/          Dock, PeopleRail, PrizeTabs, DotSphere, RevealOverlay, modals, settings tabs
  helper/
    store.js           reactive state, persistence, prize / winner actions
    dotsphere.js       canvas engine for the sphere
    draw.js            unbiased random picking
    sound.js           WebAudio synthesis
    i18n.js, guide.js  EN/VN strings
```

## Notes

- Data lives in the browser of the machine you use, so run the whole event on the same browser. Use **Settings → Data → Reset program** before the real draw if you tested it.
- Audio starts after the first click (browser policy).

## License

MIT. Originally derived from [vitozyf/lucky-draw](https://github.com/vitozyf/lucky-draw) (MIT); see `LICENSE`.
