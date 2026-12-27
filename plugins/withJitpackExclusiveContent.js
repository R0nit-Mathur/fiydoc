const { withProjectBuildGradle } = require('expo/config-plugins');

const MARKER = '// @fiydoc:jitpack-exclusive-content';
const JITPACK_EXCLUSIVE = `${MARKER}
    exclusiveContent {
      forRepository {
        maven { url 'https://www.jitpack.io' }
      }
      filter {
        includeGroupByRegex 'com\\\\.github\\\\..*'
      }
    }`;

/**
 * Ensures JitPack-hosted artifacts (e.g. com.github.Dimezis:BlurView used by expo-blur)
 * are resolved exclusively from JitPack rather than hitting Maven Central first
 * (which can return HTTP 429 Too Many Requests on shared EAS Build runners).
 */
function withJitpackExclusiveContent(config) {
  return withProjectBuildGradle(config, (modConfig) => {
    const { contents } = modConfig.modResults;
    if (contents.includes(MARKER)) {
      return modConfig;
    }

    const jitpackRegex = /^[ \t]*maven\s*\{\s*url\s+['"]https:\/\/www\.jitpack\.io['"]\s*\}[ \t]*$/m;
    if (jitpackRegex.test(contents)) {
      modConfig.modResults.contents = contents.replace(jitpackRegex, JITPACK_EXCLUSIVE);
    } else {
      modConfig.modResults.contents = `${contents.trimEnd()}\n\nallprojects {\n  repositories {\n${JITPACK_EXCLUSIVE}\n  }\n}\n`;
    }

    return modConfig;
  });
}

module.exports = withJitpackExclusiveContent;
