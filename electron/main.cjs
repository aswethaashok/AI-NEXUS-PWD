const { app, BrowserWindow, Menu, dialog, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { LocalEngine, engineReady, MAC_ARM64 } = require("./local-engine.cjs");
const { startLocalWeb } = require("./local-web.cjs");
const { readRuntimeConfig, chooseRuntime, saveRuntimeConfig } = require("./runtime-setup.cjs");

let webServer;
let mainWindow;
let localEngine;
let quitting = false;
let startupInProgress = true;
const APP_URL = "http://localhost:4173";
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DIST_ROOT = path.join(PROJECT_ROOT, "dist");

app.setName("AI NEXUS");
if (process.platform === "win32") app.setAppUserModelId("com.ainexus.pwd");

async function startEngine() {
    const userDataDir = app.getPath("userData");
    const options = {
        projectRoot: PROJECT_ROOT,
        resourcesDir: process.resourcesPath,
        userDataDir,
        downloadsDir: app.getPath("downloads")
    };
    localEngine = new LocalEngine({ ...options, selection: readRuntimeConfig(userDataDir) });
    const ready = await engineReady();
    const defaults = localEngine.findFiles();
    const forceSetup = process.argv.includes("--setup-local-ai");
    if (forceSetup || (!ready && (!defaults.executable || !defaults.model))) {
        const selected = await chooseRuntime({ app, dialog, defaults });
        if (selected) localEngine = new LocalEngine({ ...options, selection: selected });
        else if (!ready && (!defaults.executable || !defaults.model)) {
            return "Local AI setup was skipped. Restart NEXUS to configure your files.";
        }
    }

    try {
        await localEngine.start();
        return null;
    } catch (error) {
        if (quitting) return error.message;
        const files = localEngine.findFiles();
        const canTryCpu = MAC_ARM64 && files.executable && files.model && Number(files.gpuLayers) > 0;
        const retry = await dialog.showMessageBox({
            type: "warning",
            title: "Local AI startup",
            message: "The AI engine could not start",
            detail: error.message,
            buttons: canTryCpu
                ? ["Try CPU mode", "Choose different files or mode", "Continue without AI"]
                : ["Choose different files or mode", "Continue without AI"],
            defaultId: canTryCpu ? 0 : 1, cancelId: canTryCpu ? 2 : 1
        });
        if (canTryCpu && retry.response === 0) {
            const selection = { enginePath: files.executable, modelPath: files.model, gpuLayers: 0 };
            localEngine = new LocalEngine({ ...options, selection });
            try {
                await localEngine.start();
                saveRuntimeConfig(userDataDir, selection);
                return null;
            } catch (cpuError) { return cpuError.message; }
        }
        if (retry.response === (canTryCpu ? 1 : 0)) {
            const selection = await chooseRuntime({ app, dialog, defaults: localEngine.findFiles() });
            if (selection) {
                localEngine = new LocalEngine({ ...options, selection });
                try { await localEngine.start(); return null; }
                catch (retryError) { return retryError.message; }
            }
        }
        return error.message;
    }
}

async function refreshUpdatedUI() {
    // Remove only obsolete service worker registrations after a new build.
    // Keep login, local storage, IndexedDB and model CacheStorage intact.
    const hash = crypto.createHash("sha256");
    hash.update(fs.readFileSync(path.join(DIST_ROOT, "index.html")));
    const worker = path.join(DIST_ROOT, "sw.js");
    if (fs.existsSync(worker)) hash.update(fs.readFileSync(worker));
    const buildId = hash.digest("hex");
    const marker = path.join(app.getPath("userData"), "nexus-ui-build.txt");
    const previous = fs.existsSync(marker) ? fs.readFileSync(marker, "utf8") : "";
    if (previous !== buildId) {
        await mainWindow.webContents.session.clearStorageData({
            origin: APP_URL, storages: ["serviceworkers"]
        });
        fs.writeFileSync(marker, buildId, "utf8");
        console.log("[NEXUS] Updated UI ready.");
    }
}

async function startNexus() {
    webServer = await startLocalWeb(DIST_ROOT);
    console.log("[NEXUS] Local workspace ready on " + APP_URL);
    let engineError = null;
    try { engineError = await startEngine(); }
    catch (error) { engineError = error.message; }
    if (quitting) return;

    if (process.platform === "darwin") {
        Menu.setApplicationMenu(Menu.buildFromTemplate([
            { role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }
        ]));
    } else Menu.setApplicationMenu(null);
    mainWindow = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        title: "AI NEXUS",
        ...(process.platform === "win32" ? { icon: path.join(__dirname, "nexus.ico") } : {}),
        backgroundColor: "#10101e",
        show: false,
        webPreferences: {
            nodeIntegration: false, contextIsolation: true, sandbox: true
        }
    });
    mainWindow.on("page-title-updated", event => event.preventDefault());

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith("https://")) shell.openExternal(url).catch(console.error);
        return { action: "deny" };
    });
    mainWindow.webContents.on("will-navigate", (event, url) => {
        if (new URL(url).origin !== APP_URL) event.preventDefault();
    });
    mainWindow.on("closed", () => { mainWindow = null; });
    await refreshUpdatedUI();
    await mainWindow.loadURL(APP_URL);
    if (!mainWindow || quitting) { app.quit(); return; }
    mainWindow.setTitle("AI NEXUS");
    mainWindow.show();
    startupInProgress = false;

    if (engineError) {
        await dialog.showMessageBox(mainWindow, {
            type: "info", title: "Local AI unavailable",
            message: "NEXUS is open. Local chat setup is incomplete.",
            detail: engineError, buttons: ["OK"]
        });
    }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
    app.on("second-instance", () => {
        if (!mainWindow) return;
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
    });
    app.whenReady().then(startNexus).catch(error => {
        if (!quitting) dialog.showErrorBox("AI NEXUS Startup Error", error.message);
        app.quit();
    });
    app.on("window-all-closed", () => { if (!startupInProgress) app.quit(); });
    app.on("before-quit", () => {
        quitting = true;
        localEngine?.stop();
        webServer?.close();
    });
}
