import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const pins = [
  [
    'Package.swift',
    /\.package\(\s*url:\s*"https:\/\/github\.com\/tagnpin\/nvecta-ios-sdk\.git",\s*exact:\s*"([\w.+-]+)"\s*\)/g,
  ],
  [
    'RNNvectaAdsTracker.podspec',
    /url:\s*"https:\/\/github\.com\/tagnpin\/nvecta-ios-sdk\.git",\s*requirement:\s*\{\s*:kind\s*=>\s*"exactVersion",\s*:version\s*=>\s*"([\w.+-]+)"\s*\}/g,
  ],
  [
    'example/ios/ReactNativeNvectaAdsTrackerExample.xcodeproj/project.pbxproj',
    /repositoryURL\s*=\s*"https:\/\/github\.com\/tagnpin\/nvecta-ios-sdk\.git";\s*requirement\s*=\s*\{\s*kind\s*=\s*exactVersion;\s*version\s*=\s*"?([\w.+-]+)"?\s*;/g,
  ],
];

const versions = pins.map(([file, pattern]) => {
  const contents = readFileSync(new URL(file, root), 'utf8');
  const matches = [...contents.matchAll(pattern)];
  if (matches.length !== 1) {
    throw new Error(
      `Expected one exact nvecta-ios-sdk version in ${file}, found ${matches.length}.`
    );
  }
  return { file, version: matches[0][1] };
});

if (new Set(versions.map(({ version }) => version)).size !== 1) {
  const details = versions.map(({ file, version }) => `  ${file}: ${version}`);
  throw new Error(`nvecta-ios-sdk version pins differ:\n${details.join('\n')}`);
}

console.log(`All nvecta-ios-sdk version pins match (${versions[0].version}).`);
