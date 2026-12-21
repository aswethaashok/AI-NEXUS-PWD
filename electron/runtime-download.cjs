// Pinned upstream artifacts. Never launch a newly downloaded engine until its
// size and SHA-256 digest have both been checked.
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

const ENGINE = Object.freeze({
    name: "llama-b13145-bin-win-cpu-x64.zip",
    url: "https://github.com/ggml-org/llama.cpp/releases/download/b13145/llama-b13145-bin-win-cpu-x64.zip",
    bytes: 25674735,
    sha256: "133c17df7c92dca90e69a66f986448286f0fe83f79df602e4fef8f91f4bbb5e8"
});
const MODEL = Object.freeze({
    name: "Qwen3-4B-Q4_K_M.gguf",
    url: "https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/a9a60d009fa7ff9606305047c2bf77ac25dbec49/Qwen3-4B-Q4_K_M.gguf",
    bytes: 2497280256,
    sha256: "7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5"
});
const MAX_EXTRACTED = 512 * 1024 * 1024;
const RESERVE = 256 * 1024 * 1024;

function trustedDownloadUrl(value) {
    const url = new URL(value);
    const host = url.hostname;
    const allowed = host === "github.com" || host === "release-assets.githubusercontent.com" ||
        host === "objects.githubusercontent.com" || host === "github-releases.githubusercontent.com" ||
        host === "huggingface.co" || host.endsWith(".huggingface.co") || host.endsWith(".hf.co");
    if (url.protocol !== "https:" || url.username || url.password || url.port || !allowed) {
        throw new Error("Unexpected download redirect. Setup stopped for your safety.");
    }
    return url.toString();
}

async function responseForDownload(url, signal, fetchImpl) {
    for (let redirects = 0; redirects < 8; redirects++) {
        const response = await fetchImpl(trustedDownloadUrl(url), {
            redirect: "manual", signal, headers: { "User-Agent": "AI-NEXUS-local-setup/0.1.1" }
        });
        if ([301, 302, 303, 307, 308].includes(response.status)) {
            const location = response.headers.get("location");
            if (response.body) await response.body.cancel();
            if (!location) throw new Error("Download redirect has no destination.");
            url = new URL(location, url).toString();
            continue;
        }
        if (!response.ok || response.status !== 200 || !response.body) {
            if (response.body) await response.body.cancel();
            throw new Error("Download failed (HTTP " + response.status + "). Check internet and try again.");
        }
        return response;
    }
    throw new Error("Too many download redirects.");
}

async function downloadVerified(asset, destination, {
    signal, onProgress = () => {}, fetchImpl = globalThis.fetch
} = {}) {
    signal?.throwIfAborted();
    await fsp.mkdir(path.dirname(destination), { recursive: true });
    if (fs.existsSync(destination)) throw new Error("Download destination already exists; existing files were not overwritten.");
    const partial = destination + "." + crypto.randomUUID() + ".part";
    const stall = new AbortController();
    const combined = signal ? AbortSignal.any([signal, stall.signal]) : stall.signal;
    let timer;
    let received = 0;
    const hash = crypto.createHash("sha256");
    const resetTimeout = () => {
        clearTimeout(timer);
        timer = setTimeout(() => stall.abort(new Error("Download connection stalled. Try again.")), 60000);
        timer.unref?.();
    };
    try {
        resetTimeout();
        const response = await responseForDownload(asset.url, combined, fetchImpl);
        const length = response.headers.get("content-length");
        if (length !== null && Number(length) !== asset.bytes) {
            await response.body.cancel();
            throw new Error("Download size does not match the published artifact.");
        }
        const meter = new Transform({
            transform(chunk, encoding, callback) {
                resetTimeout();
                received += chunk.length;
                if (received > asset.bytes) return callback(new Error("Download exceeded its expected size."));
                hash.update(chunk);
                onProgress(received, asset.bytes);
                callback(null, chunk);
            }
        });
        onProgress(0, asset.bytes);
        await pipeline(Readable.fromWeb(response.body), meter,
            fs.createWriteStream(partial, { flags: "wx" }), { signal: combined });
        combined.throwIfAborted();
        if (received !== asset.bytes ||
            hash.digest("hex").toLowerCase() !== asset.sha256.toLowerCase()) {
            throw new Error("Download verification failed. The incomplete or modified file was discarded.");
        }
        if (fs.existsSync(destination)) throw new Error("Another file appeared in the download destination.");
        await fsp.rename(partial, destination);
        return destination;
    } catch (error) {
        if (signal?.aborted) throw signal.reason || new Error("Setup cancelled.");
        if (stall.signal.aborted) throw stall.signal.reason;
        throw error;
    } finally {
        clearTimeout(timer);
        await fsp.rm(partial, { force: true }).catch(() => {});
    }
}

// The archive is already SHA-256 verified. Check entry count, expanded size,
// names, and destination containment before using the built-in Windows ZIP reader.
const PS_EXTRACT = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zipPath = $env:NEXUS_VERIFIED_ZIP
$dest = [IO.Path]::GetFullPath($env:NEXUS_EXTRACT_DIR).TrimEnd([char]92) + [char]92
$archive = [IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    if ($archive.Entries.Count -gt 4096) { throw 'Too many ZIP entries.' }
    [long]$total = 0
    $seen = @{}
    foreach ($entry in $archive.Entries) {
        $name = $entry.FullName.Replace([char]47, [char]92)
        if ([IO.Path]::IsPathRooted($name) -or $name.Contains(':') -or ($name.Split([char]92) -contains '..')) {
            throw 'Invalid ZIP entry path.'
        }
        $target = [IO.Path]::GetFullPath([IO.Path]::Combine($dest, $name))
        if (-not $target.StartsWith($dest, [StringComparison]::OrdinalIgnoreCase)) {
            throw 'ZIP entry outside the extraction directory.'
        }
        $normalized = $target.TrimEnd([char]92).ToLowerInvariant()
        if ($seen.ContainsKey($normalized)) { throw 'Duplicate ZIP path.' }
        $seen[$normalized] = $true
        if ((($entry.ExternalAttributes -shr 16) -band 61440) -eq 40960) { throw 'ZIP symlinks are not allowed.' }
        $total += $entry.Length
        if ($total -gt 536870912) { throw 'ZIP expanded size exceeds the setup limit.' }
    }
} finally { $archive.Dispose() }
[IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $env:NEXUS_EXTRACT_DIR)
`;

async function extractWindowsZip(archive, destination, signal) {
    if (process.platform !== "win32") throw new Error("Automatic Windows engine extraction is available only on Windows.");
    signal?.throwIfAborted();
    const powershell = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    await new Promise((resolve, reject) => {
        const child = spawn(powershell, ["-NoProfile", "-NonInteractive", "-Command", PS_EXTRACT], {
            shell: false, windowsHide: true, signal,
            env: { ...process.env, NEXUS_VERIFIED_ZIP: archive, NEXUS_EXTRACT_DIR: destination },
            stdio: ["ignore", "ignore", "pipe"]
        });
        let failure;
        let stderr = "";
        child.stderr.on("data", data => { if (stderr.length < 5000) stderr += data.toString().slice(0, 5000 - stderr.length); });
        child.on("error", error => { failure = error; });
        child.on("close", code => {
            if (signal?.aborted) return reject(signal.reason || new Error("Setup cancelled."));
            if (failure) return reject(failure);
            if (code !== 0) return reject(new Error("AI engine extraction failed. " + stderr.trim().slice(0, 500)));
            resolve();
        });
    });
}

function isFile(p) {
    try { return typeof p === "string" && fs.statSync(p).isFile(); }
    catch { return false; }
}

function findServer(folder) {
    const matches = [];
    function walk(dir, depth) {
        if (depth > 5) throw new Error("Unexpected engine archive folder structure.");
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const file = path.join(dir, entry.name);
            if (entry.isSymbolicLink()) throw new Error("Unexpected symlink in runtime.");
            if (entry.isDirectory()) walk(file, depth + 1);
            else if (entry.isFile() && entry.name.toLowerCase() === "llama-server.exe") matches.push(file);
        }
    }
    walk(folder, 0);
    if (matches.length !== 1) throw new Error("Could not identify a single llama-server.exe in the engine archive.");
    return matches[0];
}

function managedEngine(userData) {
    if (process.platform === "darwin") return null; // Mac runtime is bundled, never reuse the Windows executable.
    const dir = path.join(userData, "managed-runtime");
    try {
        const record = JSON.parse(fs.readFileSync(path.join(dir, "engine-install.json"), "utf8"));
        if (record.archiveSha256 !== ENGINE.sha256 || typeof record.relativePath !== "string") return null;
        const executable = path.resolve(dir, record.relativePath);
        if (!executable.startsWith(path.resolve(dir) + path.sep) ||
            path.basename(executable).toLowerCase() !== "llama-server.exe" || !isFile(executable)) return null;
        return executable;
    } catch { return null; }
}

function checkFreeSpace(folder, required) {
    if (!required) return;
    let stat;
    try { stat = fs.statfsSync(folder, { bigint: true }); }
    catch { return; } // Some file systems cannot report free space; writes will report errors.
    const available = stat.bavail * stat.bsize;
    if (available < BigInt(required + RESERVE)) {
        const gib = (required + RESERVE) / (1024 ** 3);
        throw new Error("Not enough free disk space. Keep at least " + gib.toFixed(1) + " GiB available on the drive containing the NEXUS user data.");
    }
}

async function setupLocalRuntime(userData, defaults = {}, {
    signal, onProgress = () => {}, fetchImpl = globalThis.fetch,
    extract = extractWindowsZip
} = {}) {
    await fsp.mkdir(userData, { recursive: true });
    signal?.throwIfAborted();
    const isMac = process.platform === "darwin";
    if (isMac && process.arch !== "arm64") {
        throw new Error("This Mac beta supports Apple Silicon only.");
    }
    if (isMac && (!isFile(defaults.executable) || path.basename(defaults.executable) !== "llama-server")) {
        throw new Error("The Apple Silicon engine is missing. Install the complete NEXUS Mac application or choose trusted existing Mac AI files.");
    }
    let enginePath = isFile(defaults.executable) ? defaults.executable : managedEngine(userData);
    let gpuLayers = enginePath && enginePath === defaults.executable && /^\d+$/.test(String(defaults.gpuLayers))
        ? Math.min(999, Number(defaults.gpuLayers)) : isMac ? 99 : 0;
    const modelDestination = path.join(userData, "models", "qwen3", MODEL.name);
    let modelPath = isFile(defaults.model) ? defaults.model : isFile(modelDestination) ? modelDestination : null;
    const needed = (enginePath ? 0 : ENGINE.bytes + MAX_EXTRACTED) + (modelPath ? 0 : MODEL.bytes);
    checkFreeSpace(userData, needed);
    const downloadBytes = (enginePath ? 0 : ENGINE.bytes) + (modelPath ? 0 : MODEL.bytes);
    let completed = 0;
    const progress = (stage, bytes = 0, total = 0) => {
        onProgress({ stage, received: completed + bytes, total: downloadBytes, fileBytes: bytes, fileTotal: total });
    };

    if (!enginePath) {
        const managed = path.join(userData, "managed-runtime");
        await fsp.mkdir(managed, { recursive: true });
        const work = await fsp.mkdtemp(path.join(managed, "installing-"));
        let installed;
        try {
            const zip = path.join(work, ENGINE.name);
            await downloadVerified(ENGINE, zip, {
                signal, fetchImpl, onProgress: (bytes, total) => progress("Downloading AI engine", bytes, total)
            });
            completed += ENGINE.bytes;
            progress("Verified engine · extracting files");
            const expanded = path.join(work, "engine");
            await fsp.mkdir(expanded);
            await extract(zip, expanded, signal);
            signal?.throwIfAborted();
            const server = findServer(expanded);
            const relative = path.relative(expanded, server);
            installed = path.join(managed, "llama-b13145-cpu-" + crypto.randomUUID());
            await fsp.rename(expanded, installed);
            enginePath = path.join(installed, relative);
            gpuLayers = 0; // Windows x64 CPU build, not CUDA.
            await fsp.writeFile(path.join(managed, "engine-install.json"), JSON.stringify({
                archiveSha256: ENGINE.sha256, relativePath: path.relative(managed, enginePath)
            }, null, 2), "utf8");
        } finally {
            // Delete only the private temporary directory created by this call.
            await fsp.rm(work, { recursive: true, force: true }).catch(() => {});
        }
    }
    signal?.throwIfAborted();
    if (!modelPath) {
        await downloadVerified(MODEL, modelDestination, {
            signal, fetchImpl, onProgress: (bytes, total) => progress("Downloading Qwen3 model", bytes, total)
        });
        completed += MODEL.bytes;
        modelPath = modelDestination;
    }
    signal?.throwIfAborted();
    progress("Local AI files ready");
    return { enginePath, modelPath, gpuLayers };
}

module.exports = { ENGINE, MODEL, downloadVerified, setupLocalRuntime, trustedDownloadUrl, managedEngine };
