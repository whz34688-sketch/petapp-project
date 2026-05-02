const usesCleartextTraffic = process.env.APP_USES_CLEARTEXT_TRAFFIC !== "false";

module.exports = ({ config }) => ({
  ...config,
  plugins: (config.plugins || []).map((plugin) => {
    if (Array.isArray(plugin) && plugin[0] === "expo-build-properties") {
      return [
        "expo-build-properties",
        {
          android: {
            usesCleartextTraffic,
          },
        },
      ];
    }

    return plugin;
  }),
});
