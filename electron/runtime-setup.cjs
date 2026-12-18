const fs = require("node:fs");
const path = require("node:path");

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
        message: "Choose your local AI files",
        detail: "Select a trusted llama.cpp Windows runtime and your GGUF model. " +
            "Keep the runtime's DLL files next to llama-server.exe. NEXUS will remember these locations. " +
            "If you do not have these files yet, continue without chat and set them up on the next launch.",
        buttons: ["Choose files", "Continue without AI"],
        defaultId: 0, cancelId: 1
    });
    if (ask.response !== 0) return null;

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
    const userData = app.getPath("userData");
    fs.mkdirSync(userData, { recursive: true });
    fs.writeFileSync(path.join(userData, "local-ai-runtime.json"), JSON.stringify(selection, null, 2), "utf8");
    return selection;
}

module.exports = { readRuntimeConfig, chooseRuntime };
