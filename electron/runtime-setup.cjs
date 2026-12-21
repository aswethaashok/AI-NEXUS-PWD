const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { MAC_ARM64, SERVER_FILENAME } = require("./local-engine.cjs");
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
        backgroundColor: "#111120",
        ...(process.platform === "win32" ? { icon: path.join(__dirname, "nexus.ico") } : {}),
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
                path.basename(data.enginePath).toLowerCase() === SERVER_FILENAME ? data.enginePath : undefined,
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
        detail: MAC_ARM64
            ? "The Apple Silicon AI engine is included. Automatic setup downloads the verified Qwen3 4B model (about 2.50 GB) if needed and reuses existing files. Allow around 4 GB free. The bundled engine uses Metal GPU acceleration by default; the model runs locally after setup."
            : "Automatic setup downloads the verified Windows x64 CPU engine and Qwen3 4B model (up to 2.53 GB total). Existing compatible files are reused; your saved NVIDIA configuration is kept. Allow around 4 GB of free space. Internet is needed only for missing downloads. You can also choose existing files or continue without AI.",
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
        title: "Select " + SERVER_FILENAME,
        defaultPath: defaults.executable || app.getPath("downloads"),
        ...(process.platform === "win32" ? { filters: [{ name: "Windows executable", extensions: ["exe"] }] } : {}),
        properties: ["openFile"]
    });
    if (engine.canceled) return null;
    const enginePath = engine.filePaths[0];
    if (!enginePath || path.basename(enginePath).toLowerCase() !== SERVER_FILENAME) {
        throw new Error("Select the trusted " + SERVER_FILENAME + " from the llama.cpp runtime folder.");
    }
    if (process.platform === "darwin") {
        try { fs.accessSync(enginePath, fs.constants.X_OK); }
        catch { throw new Error("The selected Mac AI engine is not executable. Use a trusted Apple Silicon llama.cpp build."); }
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
        detail: MAC_ARM64
            ? "Metal GPU mode is recommended for Apple Silicon. CPU mode is available if GPU startup fails."
            : "CPU mode is the compatibility option. NVIDIA GPU mode uses 16 offloaded layers and requires a compatible CUDA runtime and driver.",
        buttons: ["CPU mode", MAC_ARM64 ? "Metal GPU mode" : "NVIDIA GPU mode", "Cancel"],
        defaultId: MAC_ARM64 ? 1 : 0, cancelId: 2
    });
    if (mode.response === 2) return null;
    const selection = { enginePath, modelPath, gpuLayers: mode.response === 1 ? (MAC_ARM64 ? 99 : 16) : 0 };
    return saveRuntimeConfig(app.getPath("userData"), selection);
}

module.exports = { readRuntimeConfig, chooseRuntime, saveRuntimeConfig };
