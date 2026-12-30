module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    // Bundles the generated SQL migrations into the app as strings.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
