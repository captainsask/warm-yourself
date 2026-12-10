const path = require("node:path");

module.exports = {
  appId: "app.warmyourself.desktop",
  productName: "Warm Yourself",
  directories: {
    app: path.join(__dirname, ".build/windows-app"),
    output: path.join(__dirname, "../dist"),
  },
  files: ["package.json", "desktop/**/*"],
  // The staged app uses only built-ins; never collect the parent web app's dependencies.
  beforeBuild: () => false,
  asar: true,
  win: {
    target: [{ target: "nsis", arch: ["x64"] }],
    artifactName: "Warm-Yourself-${version}-windows-${arch}-setup.${ext}",
    signExecutable: false,
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    deleteAppDataOnUninstall: false,
  },
};
