const { withProjectBuildGradle } = require('expo/config-plugins');

const MARKER = '// @fiydoc:gradle-repositories';
const JITPACK_EXCLUSIVE = `${MARKER}
    exclusiveContent {
      forRepository {
        maven { url 'https://www.jitpack.io' }
      }
      filter {
        includeGroup 'com.github.Dimezis'
      }
    }
    exclusiveContent {
      forRepository {
        maven { url 'https://maven-central.storage-download.googleapis.com/maven2/' }
      }
      filter {
        includeGroup 'org.bouncycastle'
      }
    }`;

const RESOLUTION_BLOCK = `
// @fiydoc:force-bouncycastle
allprojects {
  configurations.all {
    resolutionStrategy {
      force 'org.bouncycastle:bcprov-jdk15to18:1.81'
    }
  }
}
`;

/**
 * 1. Scopes JitPack exclusively to com.github.Dimezis (BlurView from expo-blur)
 *    without hijacking Maven Central artifacts like com.github.bumptech.glide or
 *    com.github.penfeizhou.android.animation.
 * 2. Routes org.bouncycastle exclusively through Google's Maven Central mirror
 *    and forces the exact version 1.81 for the [1.81,1.82) dynamic range pulled
 *    by expo-updates' bcutil-jdk15to18:1.81, eliminating the maven-metadata.xml
 *    request to repo.maven.apache.org that hits HTTP 429 on EAS Build runners.
 * 3. Adds Google's official Maven Central mirror ahead of mavenCentral().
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

    // Replace the default JitPack line with scoped exclusiveContent blocks
    const jitpackRegex = /^[ \t]*maven\s*\{\s*url\s+['"]https:\/\/www\.jitpack\.io['"]\s*\}[ \t]*$/m;
    if (jitpackRegex.test(contents)) {
      contents = contents.replace(jitpackRegex, JITPACK_EXCLUSIVE);
    } else {
      contents = `${contents.trimEnd()}\n\nallprojects {\n  repositories {\n${JITPACK_EXCLUSIVE}\n  }\n}\n`;
    }

    if (!contents.includes('// @fiydoc:force-bouncycastle')) {
      contents = `${contents.trimEnd()}\n${RESOLUTION_BLOCK}`;
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = withJitpackExclusiveContent;
