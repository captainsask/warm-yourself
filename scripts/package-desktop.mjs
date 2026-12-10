import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { parseVisitorSettings } from "../desktop/windows/visitors.cjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const output = path.join(root, "dist");
const buildDirectory = path.join(root, "desktop/.build");

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: "inherit", shell: false });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} failed (${signal || `exit ${code}`}).`));
    });
  });
}

export function renderDesktopHTML(template, { artwork, interaction, audio, settings }) {
  const visitors = parseVisitorSettings(settings).visitors;
  const serialized = JSON.stringify(visitors).replaceAll("<", "\\u003c")
    .replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
  const replacements = {
    "{{CAMPFIRE}}": artwork, "{{INTERACTION}}": interaction,
    "{{AUDIO}}": audio, "{{VISITOR_SETTINGS}}": serialized,
  };
  for (const token of Object.keys(replacements)) {
    if (!template.includes(token)) throw new Error(`The desktop fire page is missing ${token}.`);
  }
  return template.replace(/\{\{(?:CAMPFIRE|INTERACTION|AUDIO|VISITOR_SETTINGS)\}\}/g,
    token => replacements[token]).replace("<head>", `<head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:;">`);
}

async function packageMac(version) {
  if (process.platform !== "darwin") throw new Error("The native Mac installer must be built on macOS with Xcode command line tools.");
  const stage = await mkdtemp(path.join(buildDirectory, "package-mac-"));
  try {
    const image = path.join(stage, "image");
    const bundle = path.join(image, "Warm Yourself.app");
    const contents = path.join(bundle, "Contents");
    await mkdir(path.join(contents, "MacOS"), { recursive: true });
    await mkdir(path.join(contents, "Resources/desktop"), { recursive: true });
    await mkdir(path.join(contents, "Resources/public"), { recursive: true });
    for (const name of ["fire.html", "visitor-settings.json"]) {
      await cp(path.join(root, "desktop", name), path.join(contents, "Resources/desktop", name));
    }
    for (const name of ["campfire.svg", "campfire-interaction.js", "campfire-audio.js"]) {
      await cp(path.join(root, "public", name), path.join(contents, "Resources/public", name));
    }
    await writeFile(path.join(contents, "Info.plist"), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>WarmYourself</string>
  <key>CFBundleIdentifier</key><string>app.warmyourself.desktop</string>
  <key>CFBundleName</key><string>Warm Yourself</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>${version}</string>
  <key>CFBundleVersion</key><string>${version}</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
`);
    const binaries = [];
    for (const arch of ["arm64", "x86_64"]) {
      const binary = path.join(stage, `WarmYourself-${arch}`);
      await run("xcrun", ["swiftc", "-O", "-target", `${arch}-apple-macosx12.0`,
        "desktop/WarmYourself.swift", "desktop/VisitorScheduler.swift", "-o", binary]);
      binaries.push(binary);
    }
    await run("lipo", ["-create", ...binaries, "-output", path.join(contents, "MacOS/WarmYourself")]);
    await run("plutil", ["-lint", path.join(contents, "Info.plist")]);
    await run("codesign", ["--force", "--sign", "-", bundle]);
    await run("codesign", ["--verify", "--strict", bundle]);
    await symlink("/Applications", path.join(image, "Applications"));
    const filename = `Warm-Yourself-${version}-mac-universal.dmg`;
    const diskImage = path.join(stage, filename);
    await run("hdiutil", ["create", "-volname", "Warm Yourself", "-srcfolder", image, "-format", "UDZO", diskImage]);
    await run("hdiutil", ["verify", diskImage]);
    await rename(diskImage, path.join(output, filename));
    console.log(`Created dist/${filename} (ad-hoc signed; not notarized).`);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function packageWindows(manifest, assets) {
  const appDirectory = path.join(buildDirectory, "windows-app");
  await mkdir(path.join(appDirectory, "desktop/windows"), { recursive: true });
  await writeFile(path.join(appDirectory, "package.json"), JSON.stringify({
    name: manifest.name, version: manifest.version, private: true,
    description: "A cozy pixel-art campfire with animated visitors.",
    author: "Warm Yourself", main: "desktop/windows/main.cjs", dependencies: {},
  }, null, 2));
  for (const name of ["main.cjs", "preload.cjs", "visitors.cjs"]) {
    await cp(path.join(root, "desktop/windows", name), path.join(appDirectory, "desktop/windows", name));
  }
  await writeFile(path.join(appDirectory, "desktop/fire.html"), renderDesktopHTML(assets.template, assets));
  await writeFile(path.join(appDirectory, "desktop/visitor-settings.json"), assets.settings);
  const { build, Platform, Arch } = await import("electron-builder");
  const electronVersion = require("electron/package.json").version;
  await build({
    projectDir: root,
    targets: Platform.WINDOWS.createTarget(["nsis"], Arch.x64),
    config: { ...require("../desktop/electron-builder.cjs"), electronVersion },
    publish: "never",
  });
}

export function selectTargets(args, platform = process.platform) {
  if (args.length === 0) return platform === "darwin" ? ["mac", "win"] : ["win"];
  if (args.length !== 1 || !["--mac", "--win"].includes(args[0])) {
    throw new Error("Usage: npm run desktop:package [-- --mac|--win]");
  }
  if (args[0] === "--mac" && platform !== "darwin") {
    throw new Error("The native Mac installer must be built on macOS.");
  }
  return [args[0].slice(2)];
}

async function main() {
  const targets = selectTargets(process.argv.slice(2));
  const manifest = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
    throw new Error("Desktop releases require a three-part numeric package version, such as 0.1.0.");
  }
  const [template, artwork, interaction, audio, settings] = await Promise.all([
    "desktop/fire.html", "public/campfire.svg", "public/campfire-interaction.js",
    "public/campfire-audio.js", "desktop/visitor-settings.json",
  ].map(name => readFile(path.join(root, name), "utf8")));
  const assets = { template, artwork, interaction, audio, settings };
  renderDesktopHTML(template, assets);
  await mkdir(output, { recursive: true });
  await mkdir(buildDirectory, { recursive: true });
  process.env.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  for (const target of targets) {
    if (target === "mac") await packageMac(manifest.version);
    else await packageWindows(manifest, assets);
  }
  console.log("Installers are in dist/. Builds are unsigned for public distribution; see README for signing requirements.");
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => {
    console.error("Could not package Warm Yourself:", error.message);
    process.exitCode = 1;
  });
}
