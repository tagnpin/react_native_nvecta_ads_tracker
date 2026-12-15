const { writeFileSync } = require('node:fs');

const pluginName = 'react_native_nvecta_ads_tracker';
const usageDescriptionKey = 'NSUserTrackingUsageDescription';
const swiftImport = 'import RNNvectaAdsTracker';
const objcHeader = 'RNNvectaAdsTracker/RNNvectaAdsTracker-Swift.h';
const objcImport = [
  '#if __has_include(<' + objcHeader + '>)',
  '#import <' + objcHeader + '>',
  '#else',
  '@import RNNvectaAdsTracker.Swift;',
  '#endif',
];

function maskCommentsAndStrings(source) {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|"""[\s\S]*?"""|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g,
    (match) => match.replace(/[^\r\n]/g, ' '),
  );
}

function closingDelimiter(code, start, open, close) {
  let depth = 1;
  for (let index = start + 1; index < code.length; index += 1) {
    if (code[index] === open) depth += 1;
    if (code[index] === close && --depth === 0) return index;
  }
  return -1;
}

function launchBodyStart(code, swift) {
  if (!swift) {
    const launch = /-\s*\(\s*BOOL\s*\)\s*application\s*:[^;{}]*\bdidFinishLaunchingWithOptions\s*:[^;{}]*\{/.exec(code);
    return launch ? launch.index + launch[0].length - 1 : -1;
  }
  for (const signature of code.matchAll(/\bfunc\s+application\s*\(/g)) {
    const open = signature.index + signature[0].length - 1;
    const close = closingDelimiter(code, open, '(', ')');
    if (close !== -1 && /\bdidFinishLaunchingWithOptions\b/.test(code.slice(open, close))) {
      return code.indexOf('{', close);
    }
  }
  return -1;
}

function topLevelMatches(code, pattern) {
  const matches = [];
  let depth = 0;
  let index = 0;
  for (const match of code.matchAll(pattern)) {
    for (; index < match.index; index += 1) {
      if ('([{'.includes(code[index])) depth += 1;
      if (')]}'.includes(code[index])) depth -= 1;
    }
    if (depth === 0) matches.push(match);
  }
  return matches;
}

function coreStartup(body, swift) {
  const calls = swift
    ? /\bRNNotifyvisitors\s*\.\s*(?:nvInitialize\s*\(|Initialize\s*\(|initialize\s*\(\s*withBrandId\s*:|nvRegister\s*\(\s*withConfiguration\s*:)/g
    : /\[\s*RNNotifyvisitors\s+(?:nvInitialize\b|Initialize\b|initializeWithBrandId\s*:|nvRegisterWithConfiguration\s*:)/g;
  const call = topLevelMatches(body, calls).filter((match) => {
    const lineStart = body.lastIndexOf('\n', match.index - 1) + 1;
    const prefix = body.slice(lineStart, match.index).trim();
    return prefix === '' || prefix.endsWith(';');
  }).at(-1);
  if (!call) return undefined;

  const open = swift ? body.indexOf('(', call.index) : call.index;
  const end = closingDelimiter(body, open, swift ? '(' : '[', swift ? ')' : ']');
  if (end === -1) return undefined;
  const semicolon = /^[ \t]*;/.exec(body.slice(end + 1));
  if (!swift && !semicolon) return undefined;
  return { start: call.index, end: end + 1 + (semicolon?.[0].length ?? 0) };
}

function explicitStartup(body, code, startAfter) {
  const anchor = startAfter.trim();
  const matches = [...body.matchAll(/[^\r\n]+/g)].filter(
    (line) =>
      line[0].trim() === anchor &&
      code.slice(line.index, line.index + line[0].length).trim(),
  );
  if (matches.length !== 1) {
    throw new Error(pluginName + ' expected one "' + anchor +
      '" line in AppDelegate’s launch method.');
  }
  const line = matches[0];
  return { start: line.index, end: line.index + line[0].length };
}

function insertStartup(body, code, swift, startAfter, newline) {
  const trackerStart = swift ? 'RNNvectaAdsTracker.start()' : '[RNNvectaAdsTracker start];';
  const statement = swift ? trackerStart + ';' : trackerStart;
  const anchor = startAfter === undefined
    ? coreStartup(code, swift)
    : explicitStartup(body, code, startAfter);

  if (anchor) {
    const indent = body.slice(body.lastIndexOf('\n', anchor.start - 1) + 1).match(/^[ \t]*/)[0];
    const lineEnd = body.indexOf('\n', anchor.end);
    const remainder = code.slice(anchor.end, lineEnd === -1 ? code.length : lineEnd);
    if (remainder.trim() || lineEnd === -1) {
      const separator = swift && !code.slice(0, anchor.end).trimEnd().endsWith(';') ? '; ' : ' ';
      return body.slice(0, anchor.end) + separator + statement + ' ' + body.slice(anchor.end);
    }
    return body.slice(0, lineEnd + 1) + indent + trackerStart + newline + body.slice(lineEnd + 1);
  }

  const finalReturn = topLevelMatches(code, /\breturn\b/g).at(-1);
  if (!finalReturn) {
    throw new Error(pluginName + ' could not find the final return in AppDelegate’s launch method.');
  }
  const index = finalReturn.index;
  const indent = body.slice(body.lastIndexOf('\n', index - 1) + 1, index);
  const insertion = indent.trim() ? statement + ' ' : trackerStart + newline + indent;
  return body.slice(0, index) + insertion + body.slice(index);
}

function updateAppDelegate(appDelegate, startAfter) {
  const swift = appDelegate.language === 'swift';
  const source = appDelegate.contents;
  const code = maskCommentsAndStrings(source);
  const open = launchBodyStart(code, swift);
  const close = open === -1 ? -1 : closingDelimiter(code, open, '{', '}');
  if (close === -1) {
    throw new Error(pluginName + ' could not find application:didFinishLaunchingWithOptions: in AppDelegate.');
  }
  const body = source.slice(open + 1, close);
  const bodyCode = code.slice(open + 1, close);
  const trackerCall = swift
    ? /\bRNNvectaAdsTracker\s*\.\s*start\s*\(\s*\)/
    : /\[\s*RNNvectaAdsTracker\s+start\s*\]/;
  if (trackerCall.test(bodyCode)) return source;

  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const updated = source.slice(0, open + 1) +
    insertStartup(body, bodyCode, swift, startAfter, newline) + source.slice(close);
  const hasImport = swift
    ? /^[ \t]*import[ \t]+RNNvectaAdsTracker\b/m.test(code)
    : /@import\s+RNNvectaAdsTracker(?:\.Swift)?\s*;|#\s*import\s*<RNNvectaAdsTracker\/RNNvectaAdsTracker-Swift\.h>/.test(code);
  if (hasImport) return updated;

  const imports = swift ? [swiftImport] : objcImport;
  const firstImport = swift ? /^[ \t]*import\b/m.exec(code) : /^[ \t]*#\s*import\b/m.exec(code);
  const index = firstImport?.index ?? 0;
  return updated.slice(0, index) + imports.join(newline) + newline + updated.slice(index);
}

module.exports = function withNvectaAdsTracker(config, options = {}) {
  const {
    IOSConfig,
    withFinalizedMod,
    withInfoPlist,
  } = require('expo/config-plugins');
  const { trackingUsageDescription, startAfter } = options;

  config = withInfoPlist(config, (mod) => {
    const description =
      trackingUsageDescription ?? mod.modResults[usageDescriptionKey];
    if (typeof description !== 'string' || !description.trim()) {
      throw new Error(
        `${pluginName} requires trackingUsageDescription or ios.infoPlist.${usageDescriptionKey} for iOS.`
      );
    }
    mod.modResults[usageDescriptionKey] = description;
    return mod;
  });

  if (startAfter === false) {
    return config;
  }

  // Run after other plugins have written their AppDelegate changes.
  return withFinalizedMod(config, [
    'ios',
    (mod) => {
      const appDelegate = IOSConfig.Paths.getAppDelegate(
        mod.modRequest.projectRoot
      );
      if (startAfter !== undefined && (typeof startAfter !== 'string' || !startAfter.trim())) {
        throw new Error(
          `${pluginName} expects startAfter to be a launch method line or false.`
        );
      }
      const updated = updateAppDelegate(appDelegate, startAfter);
      if (updated !== appDelegate.contents) {
        writeFileSync(appDelegate.path, updated, 'utf8');
      }
      return mod;
    },
  ]);
};
