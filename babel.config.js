module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'],
    env: {
      // Jest runs code as CommonJS and can't execute a bare `import()` without
      // an experimental Node flag. Metro handles `import()` itself (it is how
      // web code-splits — see src/lib/lazyLogo.tsx), so this is test-only.
      test: { plugins: ['dynamic-import-node'] },
    },
  };
};
