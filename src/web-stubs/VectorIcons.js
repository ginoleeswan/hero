// Web stand-in for the '@expo/vector-icons' index (aliased in metro.config.js).
//
// The real index re-exports ~20 icon families, and importing any one of them from
// it bundles every family's name table (hundreds of KB) and emits every font file.
// The app draws with two. __tests__/webFonts.test.ts fails if source imports a
// family that is missing here, because on web it would be undefined.
export { default as Ionicons } from '@expo/vector-icons/Ionicons';
export { default as MaterialCommunityIcons } from '@expo/vector-icons/MaterialCommunityIcons';
