// Native side of scenes.web.ts. The three DOM components resolve to their
// webview wrappers here, so three.js is not in the native JS bundle. The admin
// globe is web-only (the command center has no native screen) and draws with
// three.js directly, so native gets an inert stand-in with the same type.
import type { ComponentProps, ComponentType } from 'react';
import type { AudienceGlobe as WebAudienceGlobe } from '../admin/health/domains/audience/AudienceGlobe';

export { default as LandingPage } from '../landing/LandingPage.dom';
export { default as UniverseScene } from '../character/UniverseScene.dom';
export { default as PacketScene } from '../game/packet/PacketScene.dom';
export const AudienceGlobe: ComponentType<ComponentProps<typeof WebAudienceGlobe>> = () => null;
