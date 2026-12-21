const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const MODEL_FILE = "Qwen3-4B-Q4_K_M.gguf";
const MODEL_FOLDER = "qwen3";
const LEGACY_ENGINE_FOLDER = "llama-b13145-bin-win-cuda-12.4-x64";
const MAC_ARM64 = process.platform === "darwin" && process.arch === "arm64";
const SERVER_FILENAME = process.platform === "darwin" ? "llama-server" : "llama-server.exe";
const HEALTH_URL = "http://127.0.0.1:8080/v1/models";

function firstExistingFile(paths) {
    return paths.filter(Boolean).find(file => {
        try { return fs.statSync(file).isFile(); }
        catch { return false; }
    });
}

async function engineReady() {
    try {
        const response = await fetch(HEALTH_URL, {
            signal: AbortSignal.timeout(1500),
            cache: "no-store"
        });
        if (!response.ok) return false;
        const body = await response.json();
        return Array.isArray(body.data) && body.data.length > 0;
    } catch {
        return false;
    }
}

class LocalEngine {
    constructor({ projectRoot, resourcesDir, userDataDir, downloadsDir,
                  selection = {}, timeoutMs = 120000, pollMs = 1000 }) {
        this.projectRoot = projectRoot;
        this.resourcesDir = resourcesDir;
        this.userDataDir = userDataDir;
        this.downloadsDir = downloadsDir;
        this.selection = selection || {};
        this.timeoutMs = timeoutMs;
        this.pollMs = pollMs;
        this.child = null;
        this.stopping = false;
    }

    findFiles() {
        const executable = firstExistingFile([
            process.env.NEXUS_ENGINE_DIR &&
                path.join(process.env.NEXUS_ENGINE_DIR, SERVER_FILENAME),
            this.selection.enginePath,
            this.resourcesDir &&
                path.join(this.resourcesDir, "engine", SERVER_FILENAME),
            path.join(this.projectRoot, "engine", SERVER_FILENAME),
            process.platform === "win32" && this.downloadsDir &&
                path.join(this.downloadsDir, LEGACY_ENGINE_FOLDER, "llama-server.exe")
        ]);

        const model = firstExistingFile([
            process.env.NEXUS_MODEL_PATH,
            this.selection.modelPath,
            path.join(this.projectRoot, "models", MODEL_FOLDER, MODEL_FILE),
            path.join(this.userDataDir, "models", MODEL_FOLDER, MODEL_FILE),
            this.resourcesDir &&
                path.join(this.resourcesDir, "models", MODEL_FOLDER, MODEL_FILE)
        ]);

        const requestedLayers = process.env.NEXUS_GPU_LAYERS;
        const gpuLayers = requestedLayers && /^\d+$/.test(requestedLayers)
            ? requestedLayers
            : Number.isInteger(this.selection.gpuLayers) && this.selection.gpuLayers >= 0
                ? String(this.selection.gpuLayers)
                : MAC_ARM64 ? "99"
                    : executable && path.dirname(executable).endsWith(LEGACY_ENGINE_FOLDER) ? "16" : "0";
        return { executable, model, gpuLayers };
    }

    async start() {
        if (await engineReady()) {
            console.log("[NEXUS] Existing AI engine is ready.");
            return "reused";
        }
        if (this.stopping) throw new Error("Startup cancelled.");

        const { executable, model, gpuLayers } = this.findFiles();

        if (!executable || !model) {
            const missing = [
                !executable && SERVER_FILENAME,
                !model && MODEL_FILE
            ].filter(Boolean).join(" and ");
            throw new Error(
                "Missing " + missing + ". Check the local engine and model folders. " +
                "You can also set NEXUS_ENGINE_DIR or NEXUS_MODEL_PATH before starting."
            );
        }

        const logDir = path.join(this.userDataDir, "logs");
        fs.mkdirSync(logDir, { recursive: true });
        const logPath = path.join(logDir, "llama-server.log");
        const fd = fs.openSync(logPath, "w");
        let spawnError;
        console.log("[NEXUS] Starting local AI engine. Log: " + logPath);

        try {
            this.child = spawn(executable, [
                "-m", model,
                "-ngl", gpuLayers,
                "-c", "4096",
                "-np", "1",
                "--host", "127.0.0.1",
                "--port", "8080"
            ], {
                cwd: path.dirname(executable),
                windowsHide: true,
                stdio: ["ignore", fd, fd],
                shell: false
            });
            this.child.on("error", error => { spawnError = error; });
        } finally {
            fs.closeSync(fd);
        }

        const deadline = Date.now() + this.timeoutMs;
        try {
            while (Date.now() < deadline) {
                if (this.stopping) throw new Error("Startup cancelled.");
                if (spawnError) throw spawnError;
                if (this.child.exitCode !== null || this.child.signalCode !== null) {
                    throw new Error("AI engine exited before it became ready.");
                }
                if (await engineReady()) {
                    console.log("[NEXUS] Local AI engine ready.");
                    return "started";
                }
                await new Promise(resolve => setTimeout(resolve, this.pollMs));
            }
            throw new Error("AI engine did not become ready in time.");
        } catch (error) {
            this.stop();
            throw new Error(error.message + "\nEngine log: " + logPath);
        }
    }

    stop() {
        this.stopping = true;
        // Only stop the process that this Electron app started.
        if (this.child && this.child.exitCode === null && this.child.signalCode === null) {
            try { this.child.kill(); } catch (error) { console.error(error); }
        }
    }
}

module.exports = { LocalEngine, engineReady, MAC_ARM64, SERVER_FILENAME };
