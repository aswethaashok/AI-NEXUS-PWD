
import { useState } from "react";
import { createWorker } from "tesseract.js";
import "./OCR.css";

function OCR() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const handleImage = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (preview) URL.revokeObjectURL(preview);

    setImage(file);
    setPreview(URL.createObjectURL(file));
    setText("");
    setError("");
    setProgress(0);
  };

  const extractText = async () => {
    if (!image) {
      setError("Please upload an image first.");
      return;
    }

    setLoading(true);
    setError("");
    setText("");
    setProgress(0);

    let worker;

    try {
      worker = await createWorker("eng", 1, {
        workerPath: "/tesseract/worker.min.js",
        corePath: "/tesseract/core/",
        langPath: "/tesseract/lang",
        gzip: false,
        workerBlobURL: false,
        logger: (message) => {
          if (message.status === "recognizing text") {
            setProgress(Math.round(message.progress * 100));
          }
        },
        errorHandler: (err) => {
          console.error("Tesseract Worker Error:", err);
        },
      });

      const result = await worker.recognize(image);
      setText(result.data.text);
      setProgress(100);
    } catch (err) {
      console.error("OCR Error:", err);
      setError(err.message || "Unable to extract text. Please try again.");
    } finally {
      if (worker) await worker.terminate();
      setLoading(false);
    }
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Text copied successfully!");
    } catch {
      setError("Unable to copy text.");
    }
  };

  const clearImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(null);
    setPreview("");
    setText("");
    setError("");
    setProgress(0);
  };

  return (
    <div className="ocr-page">
      <div className="ocr-container">

        <div className="ocr-heading">
          <div className="ocr-heading-icon">✦</div>
          <div>
            <span className="ocr-eyebrow">AI NEXUS / INTELLIGENCE TOOLS</span>
            <h1>Smart OCR</h1>
            <p>Transform images into editable text with on-device AI.</p>
          </div>
        </div>

        <div className="ocr-info">
          <span className="ocr-info-icon">✧</span>
          <div>
            <strong>Private. Fast. Offline.</strong>
            <p>Your images are processed locally on your device.</p>
          </div>
          <span className="ocr-local-tag">LOCAL AI</span>
        </div>

        <div className="ocr-workspace">

          <div className="ocr-section-title">
            <div>
              <span className="ocr-step">01 / UPLOAD</span>
              <h2>Upload your image</h2>
              <p>Select an image containing text to get started.</p>
            </div>
            <span className="ocr-number">01</span>
          </div>

          <label className="ocr-upload-area">
            <input
              type="file"
              accept="image/*"
              onChange={handleImage}
            />

            {!preview ? (
              <div className="ocr-upload-content">
                <div className="ocr-upload-icon">↑</div>
                <h3>Choose an image</h3>
                <p>Click here to browse your device</p>
                <span>PNG · JPG · JPEG · WEBP</span>
              </div>
            ) : (
              <div className="ocr-preview-wrapper">
                <img
                  src={preview}
                  alt="Uploaded preview"
                  className="ocr-preview-image"
                />
                <span className="ocr-image-label">
                  IMAGE READY
                </span>
              </div>
            )}
          </label>

          {image && (
            <div className="ocr-file-details">
              <span>✓ {image.name}</span>
              <button type="button" onClick={clearImage}>
                Remove image
              </button>
            </div>
          )}

          <button
            className="ocr-extract-button"
            onClick={extractText}
            disabled={loading || !image}
          >
            {loading ? "Processing Image..." : "✦ Extract Text"}
          </button>

          {loading && (
            <div className="ocr-progress-area">
              <div className="ocr-progress-label">
                <span>Recognizing text</span>
                <strong>{progress}%</strong>
              </div>
              <div className="ocr-progress-track">
                <div
                  className="ocr-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p>Please wait while the local AI processes your image.</p>
            </div>
          )}

          {error && (
            <div className="ocr-error">
              ⚠ {error}
            </div>
          )}
        </div>

        <div className="ocr-result-section">
          <div className="ocr-section-title">
            <div>
              <span className="ocr-step">02 / RESULTS</span>
              <h2>Extracted text</h2>
              <p>Your recognised text will appear below.</p>
            </div>
            <span className="ocr-number">02</span>
          </div>

          <div className="ocr-result-box">
            {text ? (
              <>
                <textarea
                  value={text}
                  readOnly
                  rows="10"
                  aria-label="Extracted text"
                />
                <div className="ocr-result-footer">
                  <span>{text.trim().split(/\s+/).filter(Boolean).length} words extracted</span>
                  <button
                    className="ocr-copy-button"
                    onClick={copyText}
                  >
                    Copy Text ↗
                  </button>
                </div>
              </>
            ) : (
              <div className="ocr-empty-result">
                <div>▤</div>
                <h3>No text extracted yet</h3>
                <p>Upload an image and click Extract Text to see your results here.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ocr-footer-note">
          <span>✦</span>
          Powered by Tesseract.js · English OCR · On-device processing
        </div>

      </div>
    </div>
  );
}

export default OCR;
