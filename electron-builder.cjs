module.exports = {
    appId: "com.ainexus.pwd",
    productName: "AI NEXUS",
    electronVersion: "45.8.1",
    directories: {
        app: ".nexus-package",
        output: "release"
    },
    asar: true,
    npmRebuild: false,
    files: ["dist/**/*", "electron/**/*", "package.json"],
    win: {
        target: [{ target: "nsis", arch: ["x64"] }],
        icon: "electron/nexus.ico",
        artifactName: "AI-NEXUS-Setup-${version}.${ext}"
    },
    nsis: {
        oneClick: false,
        perMachine: false,
        allowToChangeInstallationDirectory: true,
        createDesktopShortcut: true,
        createStartMenuShortcut: true,
        shortcutName: "AI NEXUS",
        uninstallDisplayName: "AI NEXUS"
    }
};
