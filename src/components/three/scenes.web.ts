// Every component that draws with three.js, behind ONE module, so three.js
// (800 KB) lands in exactly one lazy chunk on web. Import it only lazily:
//
//   const UniverseScene = lazy(() =>
//     import('../three/scenes').then((m) => ({ default: m.UniverseScene })),
//   );
//
// Why one module: Expo's web serializer moves any module that two or more lazy
// chunks share into `__common`, which every page loads. With several consumers
// each lazy-loaded on its own (landing, social-web, the admin globe), three.js
// was shared by all of their chunks and so went straight back into `__common`. Here
// it is shared by none. The cost is that each of those screens also fetches
// the other components' code — about 40 KB gzipped, against three.js's
// ~200 KB on every page.
//
// Add a new three.js consumer HERE rather than importing 'three' anywhere else.
export { default as LandingPage } from '../landing/LandingPage.dom';
export { default as UniverseScene } from '../character/UniverseScene.dom';
export { default as PacketScene } from '../game/packet/PacketScene.dom';
export { AudienceGlobe } from '../admin/health/domains/audience/AudienceGlobe';
