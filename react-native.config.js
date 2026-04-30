// react-native.config.js
module.exports = {
    dependencies: {
      // Manually confirm problematic packages are listed
      "react-native-picker-picker": {
        platforms: {
          ios: null,
        },
      },
    },
  };
  module.exports = {
    dependencies: {
      '@react-native-picker/picker': {
        platforms: {
          android: {
            codegenConfig: null,
          },
        },
      },
    },
  };
  