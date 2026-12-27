const { withProjectBuildGradle } = require('expo/config-plugins');

const MARKER = '// @fiydoc:gradle-repositories';
const MAVEN_CENTRAL_MIRROR = "    maven { url 'https://maven-central.storage-download.googleapis.com/maven2/' }";
const JITPACK_EXCLUSIVE = `${MARKER}
    exclusiveContent {
      forRepository {
        maven { url 'https://www.jitpack.io' }
      }
      filter {
        includeGroup 'com.github.Dimezis'
      }
    }`;

/**
 * 1. Scopes JitPack exclusively to com.github.Dimezis (BlurView from expo-blur)
 *    without hijacking Maven Central artifacts like com.github.bumptech.glide or
 *    com.github.penfeizhou.android.animation.
 * 2. Adds Google's official Maven Central mirror ahead of mavenCentral() so
 *    EAS Build runners avoid repo.maven.apache.org HTTP 429 rate limits.
 */
function withJitpackExclusiveContent(config) {
  return withProjectBuildGradle(config, (modConfig) => {
    let { contents } = modConfig.modResults;
    if (contents.includes(MARKER)) {
      return modConfig;
    }

    // Add Google's Maven Central mirror before every mavenCentral() entry
    contents = contents.replace(
      /^([ \t]*)mavenCentral\(\)[ \t]*$/gm,
      `$1maven { url 'https://maven-central.storage-download.googleapis.com/maven2/' }\n$1mavenCentral()`
    );

    // Replace the default JitPack line with an exclusiveContent block scoped strictly to com.github.Dimezis
    const jitpackRegex = /^[ \t]*maven\s*\{\s*url\s+['"]https:\/\/www\.jitpack\.io['"]\s*\}[ \t]*$/m;
    if (jitpackRegex.test(contents)) {
      contents = contents.replace(jitpackRegex, JITPACK_EXCLUSIVE);
    } else {
      contents = `${contents.trimEnd()}\n\nallprojects {\n  repositories {\n${JITPACK_EXCLUSIVE}\n  }\n}\n`;
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = withJitpackExclusiveContent;
