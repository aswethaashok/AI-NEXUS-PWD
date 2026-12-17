const { app, BrowserWindow, Menu, dialog, shell } = require("electron");
const path = require("node:path");
const { LocalEngine } = require("./local-engine.cjs");

let previewServer;
let mainWindow;
let localEngine;
let quitting = false;
const APP_URL = "http://localhost:4173";
const PROJECT_ROOT = path.resolve(__dirname, "..");

app.setName("AI NEXUS");

async function startNexus() {
    const { preview } = await import("vite");
    previewServer = await preview({
        root: PROJECT_ROOT,
        preview: {
            host: "localhost",
            port: 4173,
            strictPort: true
        }
    });

    localEngine = new LocalEngine({
        projectRoot: PROJECT_ROOT,
        resourcesDir: process.resourcesPath,
        userDataDir: app.getPath("userData"),
        downloadsDir: app.getPath("downloads")
    });
    let engineError = null;
    try {
        await localEngine.start();
    } catch (error) {
        engineError = error.message;
        console.error("[NEXUS] " + engineError);
    }
    if (quitting) return;

    Menu.setApplicationMenu(null);
    mainWindow = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        title: "AI NEXUS",
        backgroundColor: "#10101e",
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith("https://")) {
            shell.openExternal(url).catch(console.error);
        }
        return { action: "deny" };
    });
    mainWindow.webContents.on("will-navigate", (event, url) => {
        if (new URL(url).origin !== APP_URL) event.preventDefault();
    });

    mainWindow.on("closed", () => { mainWindow = null; });
    // NEXUS_UI_BUILD_REFRESH
    const fs = require("node:fs");
    const crypto = require("node:crypto");

    const buildId = crypto.createHash("sha256")
        .update(fs.readFileSync(path.join(PROJECT_ROOT, "dist", "index.html")))
        .digest("hex");

    const marker = path.join(app.getPath("userData"), "nexus-ui-build.txt");
    const previous = fs.existsSync(marker)
        ? fs.readFileSync(marker, "utf8") : "";

    if (previous !== buildId) {
        await mainWindow.webContents.session.clearStorageData({
            origin: APP_URL,
            storages: ["serviceworkers"]
        });
        fs.writeFileSync(marker, buildId);
        console.log("[NEXUS] Updated UI ready.");
    }

    await mainWindow.loadURL(APP_URL);

    if (engineError && mainWindow && !quitting) {
        await dialog.showMessageBox(mainWindow, {
            type: "warning",
            title: "Local AI unavailable",
            message: "NEXUS is open, but the local AI engine could not start.",
            detail: engineError + "\nOther workspace features remain accessible.",
            buttons: ["OK"]
        });
    }
}

if (!app.requestSingleInstanceLock()) {
    app.quit();
} else {
    app.on("second-instance", () => {
        if (!mainWindow) return;
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
    });
    app.whenReady().then(startNexus).catch(error => {
        if (!quitting) dialog.showErrorBox("AI NEXUS Startup Error", error.message);
        app.quit();
    });
    app.on("window-all-closed", () => app.quit());
    app.on("before-quit", () => {
        quitting = true;
        localEngine?.stop();
        previewServer?.httpServer.close();
    });
}
