
import { useState } from "react";
import { loadTranslator, translateText, getTranslationEngine } from "./translatorEngine";
import "./Translator.css";

function Translator() {
  const [direction, setDirection] = useState("en-ta");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [engineLabel, setEngineLabel] = useState(getTranslationEngine);

  const sourceLanguage =
    direction === "en-ta" ? "English" : "Tamil";

  const targetLanguage =
    direction === "en-ta" ? "Tamil" : "English";

  const swapLanguages = () => {
    setDirection(direction === "en-ta" ? "ta-en" : "en-ta");
    setInput(output);
    setOutput("");
    setError("");
    setProgress("");
  };

  const handleTranslate = async () => {
    if (!input.trim()) {
      setError("Please enter text to translate.");
      return;
    }

    setLoading(true);
    setError("");
    setOutput("");
    setProgress("Loading AI translation model...");

    try {
      await loadTranslator((info) => {
        if (info.status === "progress") {
          setProgress(
            `Downloading model: ${Math.round(info.progress || 0)}%`
          );
        } else if (info.status) {
          setProgress(info.status);
        }
      });

      setEngineLabel(getTranslationEngine());
      setProgress("Translating your text...");

      const translated = await translateText(input, direction);

      setEngineLabel(getTranslationEngine());
      setOutput(translated);
      setProgress("Translation completed successfully!");
    } catch (err) {
      setEngineLabel(getTranslationEngine());
      console.error("Translation error:", err);
      setError(
        err.message || "Unable to translate. Please try again."
      );
      setProgress("");
    } finally {
      setLoading(false);
    }
  };

  const clearText = () => {
    setInput("");
    setOutput("");
    setError("");
    setProgress("");
  };

  const copyOutput = async () => {
    if (!output) return;

    try {
      await navigator.clipboard.writeText(output);
      setProgress("Translation copied successfully!");
    } catch {
      setError("Unable to copy the translated text.");
    }
  };

  return (
    <div className="translator-page">
      <div className="translator-container">

        <div className="translator-heading">
          <span className="translator-eyebrow">
            AI NEXUS / LANGUAGE INTELLIGENCE
          </span>

          <h1>AI Translator</h1>

          <p>
            Translate between English and Tamil using
            your local AI model.
          </p>
        </div>

        <div className="translator-info">
          <span>✦</span>
          Your text is processed using an AI model on your device.
        </div>

        <div className="translator-language-bar">
          <div className="language-box">
            <span>FROM</span>
            <strong>{sourceLanguage}</strong>
          </div>

          <button
            className="swap-button"
            onClick={swapLanguages}
            disabled={loading}
            title="Swap languages"
          >
            ⇄
          </button>

          <div className="language-box">
            <span>TO</span>
            <strong>{targetLanguage}</strong>
          </div>
        </div>

        <div className="translator-workspace">

          <div className="translator-panel">
            <div className="translator-panel-heading">
              <span>{sourceLanguage}</span>
              <span>{input.length} characters</span>
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                direction === "en-ta"
                  ? "Enter your English text here..."
                  : "உங்கள் தமிழ் உரையை இங்கே உள்ளிடவும்..."
              }
              maxLength={2000}
              disabled={loading}
            />

            <div className="translator-panel-footer">
              <button onClick={clearText} disabled={loading}>
                Clear
              </button>
            </div>
          </div>

          <div className="translator-panel output-panel">
            <div className="translator-panel-heading">
              <span>{targetLanguage}</span>
              <span>{output.length} characters</span>
            </div>

            <div className="translator-output">
              {output || (
                <span className="translator-placeholder">
                  Your translated text will appear here...
                </span>
              )}
            </div>

            <div className="translator-panel-footer">
              <button onClick={copyOutput} disabled={!output}>
                Copy
              </button>
            </div>
          </div>

        </div>

        <button
          className="translate-button"
          onClick={handleTranslate}
          disabled={loading || !input.trim()}
        >
          {loading ? "Processing..." : "✦ Translate Text"}
        </button>

        {loading && (
          <div className="translator-progress">
            <div className="translator-spinner"></div>
            <span>{progress || "Preparing translation..."}</span>
          </div>
        )}

        {error && (
          <div className="translator-error">
            {error}
          </div>
        )}

        <div className="translator-note">
          AI NEXUS PWD · English ↔ Tamil · {engineLabel || "Local AI Translation"}
        </div>

      </div>
    </div>
  );
}

export default Translator;
