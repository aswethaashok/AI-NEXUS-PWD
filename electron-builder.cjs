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
    mac: {
        target: [{ target: "dmg", arch: ["arm64"] }],
        category: "public.app-category.productivity",
        icon: "electron/nexus.icns",
        artifactName: "AI-NEXUS-Mac-${version}-${arch}.${ext}",
        identity: "-", // Ad-hoc test build; not Developer ID signed/notarized.
        hardenedRuntime: false,
        notarize: false,
        extraResources: [{ from: ".nexus-package/mac-engine", to: "engine", filter: ["**/*"] }]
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
