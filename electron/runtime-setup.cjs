const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { setupLocalRuntime } = require("./runtime-download.cjs");

function saveRuntimeConfig(userData, selection) {
    fs.mkdirSync(userData, { recursive: true });
    const target = path.join(userData, "local-ai-runtime.json");
    const temporary = target + "." + crypto.randomUUID() + ".tmp";
    try {
        fs.writeFileSync(temporary, JSON.stringify(selection, null, 2), "utf8");
        fs.renameSync(temporary, target);
    } finally { if (fs.existsSync(temporary)) fs.rmSync(temporary, { force: true }); }
    return selection;
}

async function automaticSetup(app, defaults) {
    const { BrowserWindow } = require("electron");
    const controller = new AbortController();
    let finished = false;
    const win = new BrowserWindow({
        width: 550, height: 340, resizable: false, minimizable: true,
        maximizable: false, title: "AI NEXUS · Local setup",
        backgroundColor: "#111120", icon: path.join(__dirname, "nexus.ico"),
        show: false, autoHideMenuBar: true,
        webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.on("close", () => {
        if (!finished) controller.abort(new Error("Local AI setup was cancelled."));
    });
    let lastRender = 0;
    try {
        await win.loadFile(path.join(__dirname, "setup-progress.html"));
        win.webContents.on("will-navigate", event => event.preventDefault());
        win.show();
        const selection = await setupLocalRuntime(app.getPath("userData"), defaults, {
            signal: controller.signal,
            onProgress: state => {
                if (win.isDestroyed()) return;
                const now = Date.now();
                if (state.fileTotal && state.fileBytes !== state.fileTotal && now - lastRender < 250) return;
                lastRender = now;
                if (state.total) win.setProgressBar(Math.min(1, state.received / state.total));
                else win.setProgressBar(2);
                win.webContents.executeJavaScript("window.renderSetupProgress(" + JSON.stringify(state) + ")").catch(() => {});
            }
        });
        controller.signal.throwIfAborted();
        return saveRuntimeConfig(app.getPath("userData"), selection);
    } catch (error) {
        if (controller.signal.aborted) return null;
        throw error;
    } finally {
        finished = true;
        if (!win.isDestroyed()) { win.setProgressBar(-1); win.close(); }
    }
}

function readRuntimeConfig(userData) {
    try {
        const data = JSON.parse(fs.readFileSync(path.join(userData, "local-ai-runtime.json"), "utf8"));
        if (!data || typeof data !== "object") return {};
        return {
            enginePath: typeof data.enginePath === "string" && path.isAbsolute(data.enginePath) &&
                path.basename(data.enginePath).toLowerCase() === "llama-server.exe" ? data.enginePath : undefined,
            modelPath: typeof data.modelPath === "string" && path.isAbsolute(data.modelPath) &&
                path.extname(data.modelPath).toLowerCase() === ".gguf" ? data.modelPath : undefined,
            gpuLayers: Number.isInteger(data.gpuLayers) && data.gpuLayers >= 0 && data.gpuLayers <= 999
                ? data.gpuLayers : undefined
        };
    } catch { return {}; }
}

async function chooseRuntime({ app, dialog, defaults = {} }) {
    const ask = await dialog.showMessageBox({
        title: "Set up local AI",
        type: "info",
        message: "Choose how to set up your local AI",
        detail: "Automatic setup downloads the verified Windows x64 CPU engine and Qwen3 4B model (up to 2.53 GB total). Existing compatible files are reused; your saved NVIDIA configuration is kept. Allow around 4 GB of free space. Internet is needed only for missing downloads. You can also choose existing files or continue without AI.",
        buttons: ["Automatic setup", "Use existing files", "Continue without AI"],
        defaultId: 0, cancelId: 2
    });
    if (ask.response === 2) return null;
    if (ask.response === 0) {
        try { return await automaticSetup(app, defaults); }
        catch (error) {
            const retry = await dialog.showMessageBox({
                title: "Local AI setup",
                type: "warning",
                message: "Automatic setup did not complete",
                detail: error.message + "\nYou can retry by restarting NEXUS. Completed downloads are kept.",
                buttons: ["Use existing files", "Continue without AI"],
                defaultId: 0, cancelId: 1
            });
            if (retry.response !== 0) return null;
        }
    }
    return chooseManualRuntime({ app, dialog, defaults });
}

async function chooseManualRuntime({ app, dialog, defaults }) {
    const engine = await dialog.showOpenDialog({
        title: "Select llama-server.exe",
        defaultPath: defaults.executable || app.getPath("downloads"),
        filters: [{ name: "Windows executable", extensions: ["exe"] }],
        properties: ["openFile"]
    });
    if (engine.canceled) return null;
    const enginePath = engine.filePaths[0];
    if (!enginePath || path.basename(enginePath).toLowerCase() !== "llama-server.exe") {
        throw new Error("Select the trusted llama-server.exe from the llama.cpp runtime folder.");
    }
    const model = await dialog.showOpenDialog({
        title: "Select your GGUF AI model",
        defaultPath: defaults.model || app.getPath("downloads"),
        filters: [{ name: "GGUF models", extensions: ["gguf"] }],
        properties: ["openFile"]
    });
    if (model.canceled) return null;
    const modelPath = model.filePaths[0];
    if (!modelPath || path.extname(modelPath).toLowerCase() !== ".gguf") {
        throw new Error("Please select a GGUF model file.");
    }
    const mode = await dialog.showMessageBox({
        title: "Local AI performance",
        message: "Choose how to run the model",
        detail: "CPU mode is the compatibility option. NVIDIA GPU mode uses 16 offloaded layers and requires a compatible CUDA runtime and driver.",
        buttons: ["CPU mode", "NVIDIA GPU mode", "Cancel"],
        defaultId: 0, cancelId: 2
    });
    if (mode.response === 2) return null;
    const selection = { enginePath, modelPath, gpuLayers: mode.response === 1 ? 16 : 0 };
    return saveRuntimeConfig(app.getPath("userData"), selection);
}

module.exports = { readRuntimeConfig, chooseRuntime };
