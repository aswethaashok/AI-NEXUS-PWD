import { workspaceScope } from "./workspaceScope";

import { useState, useEffect, useRef, memo } from "react";
import ReactMarkdown from "react-markdown";
import LunaVisual from "./LunaVisual"; // NEXUS_LUNA_VISUAL_V1
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { loadChatbot, generateReply } from "./chatbotEngine";
import {
  createConversation,
  getAllConversations,
  getConversation,
  saveConversation,
  renameConversation,
  deleteConversation
} from "./chatStorage";
import "./Chatbot.css";
import "./SoulChat.css";
import "./SmartPill.css";
import "./ChatViewport.css";
import "./TableCopy.css";
import "./ComposerCompact.css";

import { copyRenderedTable } from "./tableClipboard";
import { personalities } from "./soulConfig";
import MemoryManager from "./MemoryManager";


const modeOptions = [
  { value: "auto", name: "Smart", hint: "Automatically adapt", icon: "✦" },
  { value: "offline", name: "Local", hint: "Private & offline", icon: "◇" },
  { value: "web", name: "Live", hint: "Explore the web", icon: "◎" },
];
function SmartModePicker({ mode, setMode, disabled }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const selected = modeOptions.find(x => x.value === mode) || modeOptions[1];
  useEffect(() => {
    if (!open) return;
    const close = e => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  return <div className="nexus-mode-picker" ref={root} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); setOpen(false); trigger.current?.focus(); } }}>
    <button ref={trigger} type="button" className="nexus-smart-pill" aria-label={`Intelligence mode: ${selected.name}`} aria-expanded={open} disabled={disabled} onClick={() => setOpen(v => !v)}>
      <span aria-hidden="true">{selected.icon}</span>{selected.name}<span className="nexus-mode-chevron" aria-hidden="true">⌄</span>
    </button>
    {open && !disabled && <div className="nexus-mode-menu" role="group" aria-label="Intelligence modes">
      {modeOptions.map(item => <button type="button" key={item.value} className="nexus-mode-option" aria-pressed={mode === item.value} onClick={() => { setMode(item.value); setOpen(false); trigger.current?.focus(); }}>
        <span className="nexus-mode-icon" aria-hidden="true">{item.icon}</span><span className="nexus-mode-copy"><strong>{item.name}</strong><span>{item.hint}</span></span>{mode === item.value && <span aria-hidden="true">✓</span>}
      </button>)}
      <div className="nexus-mode-note">Smart and Live may send questions to Tavily.</div>
    </div>}
  </div>;
}

function MarkdownCode({ children, className }) {
  const [copied, setCopied] = useState(false);
  const match = /language-([\w-]+)/.exec(className || "");
  const code = String(children).replace(/\n$/, "");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error("Unable to copy code:", err);
    }
  }

  if (match?.[1] === "nexus-visual") return <LunaVisual source={code} />;
  if (!match) return <code className="nexus-inline-code">{children}</code>;

  return (
    <div className="nexus-code-block">
      <div className="nexus-code-header">
        <span>{match[1].toUpperCase()}</span>
        <button type="button" onClick={copyCode} className="nexus-copy-button">
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <SyntaxHighlighter language={match[1]} style={oneDark} PreTag="div"
        customStyle={{ margin: 0, padding: "16px", background: "#171727",
          fontSize: "0.9rem", lineHeight: 1.6, overflowX: "auto" }}>
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

function MarkdownTable({ children }) {
  const tableRef = useRef(null);
  const timerRef = useRef(null);
  const [status, setStatus] = useState("Copy table");
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  async function copyTable() {
    window.clearTimeout(timerRef.current);
    try {
      await copyRenderedTable(tableRef.current);
      setStatus("Copied ✓");
    } catch {
      setStatus("Copy failed · retry");
    }
    timerRef.current = window.setTimeout(() => setStatus("Copy table"), 2000);
  }
  return <div className="nexus-table-block">
    <div className="nexus-table-actions">
      <button type="button" className="nexus-table-copy" onClick={copyTable} title={status} aria-label={status === "Copy table" ? "Copy this table" : status} aria-live="polite" style={{ fontSize: "18px", lineHeight: 1 }}>
        {status === "Copy table" ? "⧉" : status === "Copied ✓" ? "✓" : "!"}
      </button>
    </div>
    <div className="nexus-table-scroll"><table ref={tableRef}>{children}</table></div>
  </div>;
}

// Keep renderers stable while tokens stream in; memo prevents reparsing previous
// messages whenever the current assistant message changes.
const markdownComponents = {
  hr() { return null; },
  a({href,children}) { return <a href={href} target="_blank" rel="noopener noreferrer" style={{overflowWrap:"anywhere"}}>{children}</a>; },
  table: MarkdownTable,
  pre({ children }) { return <div className="nexus-pre">{children}</div>; },
  code({ className, children }) { return <MarkdownCode className={className}>{children}</MarkdownCode>; }
};
const markdownPlugins = [remarkGfm];
const MessageContent = memo(function MessageContent({ content, role }) {
  if (role === "user") {
    return <div className="chat-message-content">{content}</div>;
  }
  return (
    <div className="chat-message-content markdown-content">
      <ReactMarkdown remarkPlugins={markdownPlugins} components={markdownComponents}>{content || ""}</ReactMarkdown>
    </div>
  );
});

function Chatbot() {
  let soulId = "nexus";
  try {
    const owner = workspaceScope().uid;
    if (owner) soulId = localStorage.getItem("nexus_soul_" + owner) || "nexus";
  } catch { /* Use default personality. */ }
  const soul = personalities.find(p => p.id === soulId) || personalities.find(p => p.id === "nexus");
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const chatKey = "nexus_active_chat_" + workspaceScope().uid;
  useEffect(() => { if (activeId != null) { try { localStorage.setItem(chatKey, String(activeId)); } catch {} } }, [chatKey, activeId]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const controllerRef = useRef(null);
  useEffect(() => () => controllerRef.current?.abort(), []);
  const [modelReady, setModelReady] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [lastTiming, setLastTiming] = useState(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mode, setMode] = useState(() => {try {const m=localStorage.getItem("nexus_mode_"+workspaceScope().uid);return ["offline","auto","web"].includes(m)?m:"offline";}catch{return "offline";}});
  useEffect(()=>{try{localStorage.setItem("nexus_mode_"+workspaceScope().uid,mode)}catch{}},[mode]);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const composerRef = useRef(null);
  const messagesRef = useRef(null);
  const followBottom = useRef(true);
  useEffect(() => { followBottom.current = true; }, [activeId]);
  useEffect(() => {
    const el = messagesRef.current;
    if (el && followBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, loading, activeId]);
  useEffect(() => {
    if (!historyLoaded || loading || memoryOpen || !activeId) return;
    const frame = requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (focused && focused !== composerRef.current && focused.matches('input, textarea, select, [contenteditable="true"]')) return;
      composerRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [historyLoaded, loading, activeId, memoryOpen]);

  useEffect(() => {
    initializeChat();
  }, []);

  async function initializeChat() {
    try {
      let allChats = await getAllConversations();

      if (allChats.length === 0) {
        const newChat = await createConversation();
        allChats = [newChat];
      }

      setConversations(allChats);

      let rememberedId = null;
      try { rememberedId = localStorage.getItem(chatKey); } catch {}
      const latestChat = allChats.find(chat => String(chat.id) === rememberedId) || allChats[0];
      const savedChat = await getConversation(latestChat.id);

      setActiveId(latestChat.id);
      setMessages(savedChat?.messages || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load conversations.");
    } finally {
      setHistoryLoaded(true);
    }
  }

  useEffect(() => {
    if (!historyLoaded || !activeId || generating) return;

    saveConversation(activeId, messages)
      .then(() => refreshConversations())
      .catch((err) => {
        console.error("Unable to save conversation:", err);
        setError("Unable to save this conversation.");
      });
  }, [messages, activeId, historyLoaded, generating]);

  async function refreshConversations() {
    const allChats = await getAllConversations();
    setConversations(allChats);
  }

  async function startNewChat() {
    if (loading) return;

    try {
      const newChat = await createConversation();

      setConversations((current) => [newChat, ...current]);
      setActiveId(newChat.id);
      setMessages([]);
      setInput("");
      setError("");
      setProgress(modelReady ? "Local AI model ready!" : "");
    } catch (err) {
      console.error(err);
      setError("Unable to create a new chat.");
    }
  }

  async function openConversation(id) {
    if (loading || id === activeId) return;

    try {
      const chat = await getConversation(id);

      if (!chat) return;

      setActiveId(chat.id);
      setMessages(chat.messages || []);
      setInput("");
      setError("");
      setProgress(modelReady ? "Local AI model ready!" : "");
    } catch (err) {
      console.error(err);
      setError("Unable to open this conversation.");
    }
  }

  async function handleRename(id) {
    const chat = conversations.find((item) => item.id === id);
    if (!chat) return;

    const newTitle = window.prompt(
      "Enter a new conversation name:",
      chat.title
    );

    if (newTitle === null || !newTitle.trim()) return;

    try {
      await renameConversation(id, newTitle);
      await refreshConversations();
    } catch (err) {
      console.error(err);
      setError("Unable to rename conversation.");
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      await deleteConversation(id);

      const remaining = await getAllConversations();
      setConversations(remaining);

      if (id === activeId) {
        if (remaining.length > 0) {
          const nextChat = await getConversation(remaining[0].id);
          setActiveId(nextChat.id);
          setMessages(nextChat.messages || []);
        } else {
          const newChat = await createConversation();
          setConversations([newChat]);
          setActiveId(newChat.id);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error(err);
      setError("Unable to delete conversation.");
    }
  }

  async function prepareModel() {
    if (modelReady || loading) return;

    setLoading(true);
    setError("");
    setProgress("Connecting to local Qwen AI...");

    try {
      await loadChatbot((info) => {
        if (info.status) setProgress(info.status);
      });

      setModelReady(true);
      setProgress("Local AI model ready!");
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to connect to the AI model.");
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage() {
    const question = input.trim();

    if (!question || loading || controllerRef.current || !historyLoaded || !activeId) return;
    const startedAt = performance.now();
    let firstTextAt = null;
    setLastTiming(null);
    const controller = new AbortController();
    controllerRef.current = controller;
    setGenerating(true);

    setInput("");
    setError("");
    setLoading(true);

    const updatedMessages = [
      ...messages,
      { role: "user", content: question }
    ];

    setMessages([
      ...updatedMessages,
      { role: "assistant", content: "" }
    ]);

    
const conversation = [
  {
    role: "system",
    content: `You are AI NEXUS, a local offline AI assistant.

Answer in clear, natural English. Focus on the user's actual question. Give accurate, useful answers without repeating sentences or copying the question. Be concise for simple questions and explain complex topics step by step. Use examples when helpful. If a request is unclear, ask a brief clarifying question.

Your name is AI NEXUS. Distinguish your identity from the user's identity. Use personal details only when explicitly provided in the available conversation. If the user's name is not known, say so. Do not claim to remember information you cannot access.

Use valid Markdown. For tables, put the header, separator and every data row on separate lines. Put complete programs in fenced Markdown code blocks labelled with their programming language. Keep explanations outside code blocks. Use headings, lists and bold text when useful.

Be honest about uncertainty. Do not invent facts or claim internet access. Complete your answer within the available response budget. Avoid unnecessary introductions, repeated conclusions and excessive emojis.`
  },
  ...updatedMessages
];


    setProgress(`${soul.name} is thinking...`);
    let received = "";

    try {
      await loadChatbot((info) => {
        if (info.status && !controller.signal.aborted) setProgress(info.status);
      }, controller.signal);

      controller.signal.throwIfAborted();
      setModelReady(true);

      let finishReason;
      let pending = "";
      let lastFlush = 0;
      const flush = () => {
        if (!pending) return;
        const token = pending; pending = ""; lastFlush = performance.now();
        setMessages(current => current.map((m,i) => i === current.length - 1 ? {...m, content:m.content + token} : m));
      };
      try { await generateReply(conversation, (token) => {
        if(controller.signal.aborted)return;
        if (firstTextAt === null) firstTextAt = performance.now();
        received += token;
        pending += token;
        if (performance.now() - lastFlush >= 100) flush();
        setProgress(`${soul.name} is responding...`);
      }, { signal: controller.signal, mode, onFinish: (reason) => { finishReason = reason; },
        // NEXUS_LUNA_DYNAMIC_V2
        onStage: (stage) => { if(!controller.signal.aborted) setProgress(stage); },
        onReplace: (replacement) => {
          if(controller.signal.aborted)return;
          received=replacement; pending=""; lastFlush=performance.now();
          setMessages(current=>current.map((m,i)=>i===current.length-1?{...m,content:replacement}:m));
        } });
      } finally { flush(); }

      controller.signal.throwIfAborted();
      const timing = {total: (performance.now()-startedAt)/1000, first: firstTextAt === null ? null : (firstTextAt-startedAt)/1000};
      setLastTiming(timing);
      setProgress("Response ready.");
      if (finishReason === "length") setError("Response limit reached. Ask the AI to continue.");
      else if (!finishReason) setError("Response stream ended without a completion signal.");
    } catch (err) {
      if (controller.signal.aborted) {
        setProgress("Generation stopped.");
      } else {
        console.error(err);
        setError(err.message || "Unable to generate a response.");
      }

      setMessages((currentMessages) =>
        currentMessages.filter(
          (message) =>
            !(message.role === "assistant" && !message.content)
        )
      );
    } finally {
      controllerRef.current = null;
      setGenerating(false);
      setLoading(false);
      try { await saveConversation(activeId, received ? [...updatedMessages, {role:"assistant", content:received}] : updatedMessages); } catch (err) { console.error("Unable to save response", err); }
    }
  }

  const filteredConversations = conversations.filter((chat) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      chat.title.toLowerCase().includes(query) ||
      chat.messages.some((message) =>
        message.content.toLowerCase().includes(query)
      )
    );
  });

  return (
    <div className="chatbot-page nexus-chat-layout soul-chat" style={{ "--chat-soul": soul.color }}>

      {sidebarOpen && (
        <aside className="nexus-sidebar">
          <div className="nexus-sidebar-header">
            <h2>{soul.icon} {soul.name}</h2>
            <button
              className="nexus-icon-button"
              onClick={() => setSidebarOpen(false)}
              title="Close sidebar"
            >
              ×
            </button>
          </div>

          <button
            className="nexus-new-chat"
            onClick={startNewChat}
            disabled={loading || !historyLoaded}
          >
            <span>＋</span> New Chat
          </button>

          <button type="button" className="nexus-new-chat" onClick={() => setMemoryOpen(true)} disabled={loading}>
            <span>✦</span> Memory
          </button>

          <div className="nexus-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search conversations..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="nexus-recents-heading">
            <span>RECENTS</span>
            <span>{filteredConversations.length}</span>
          </div>

          <div className="nexus-conversation-list">
            {!historyLoaded && (
              <p className="nexus-empty">Loading conversations...</p>
            )}

            {historyLoaded && filteredConversations.length === 0 && (
              <p className="nexus-empty">No conversations found.</p>
            )}

            {filteredConversations.map((chat) => (
              <div
                key={chat.id}
                className={`nexus-conversation-item ${
                  activeId === chat.id ? "active" : ""
                }`}
              >
                <button
                  className="nexus-conversation-open"
                  onClick={() => openConversation(chat.id)}
                  disabled={loading}
                  title={chat.title}
                >
                  <span className="nexus-chat-symbol">▢</span>
                  <span className="nexus-chat-title">{chat.title}</span>
                </button>

                <div className="nexus-chat-actions">
                  <button
                    onClick={() => handleRename(chat.id)}
                    title="Rename conversation"
                    disabled={loading}
                  >
                    ✎
                  </button>

                  <button
                    onClick={() => handleDelete(chat.id)}
                    title="Delete conversation"
                    disabled={loading}
                  >
                    ⋯
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="nexus-sidebar-footer">
            <span aria-hidden="true" style={{
              display: "grid", placeItems: "center", width: 30, height: 30,
              flex: "0 0 30px", borderRadius: 9, fontSize: 12, fontWeight: 600,
              background: "rgba(139, 92, 246, 0.12)", border: "1px solid rgba(139, 92, 246, 0.25)"
            }}>N</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: 12, lineHeight: 1.35, fontWeight: 600, letterSpacing: "0.035em", whiteSpace: "nowrap" }}>AI NEXUS</strong>
              <small style={{ display: "block", fontSize: 10, lineHeight: 1.35, opacity: 0.7, whiteSpace: "nowrap" }}>Local workspace</small>
            </div>
          </div>
        </aside>
      )}

      {memoryOpen && (
        <div role="dialog" aria-modal="true" aria-label="NEXUS Memory" style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(5, 5, 18, 0.82)", display: "grid", placeItems: "center", padding: 16, overflow: "auto" }}>
          <MemoryManager onClose={() => setMemoryOpen(false)} />
        </div>
      )}

      <main className="nexus-chat-main">
        {!sidebarOpen && (
          <button
            className="nexus-open-sidebar"
            onClick={() => setSidebarOpen(true)}
            title="Open sidebar"
          >
            ☰
          </button>
        )}

        <div className="chatbot-container">
          <section className="chatbot-window">
            <div className="chatbot-toolbar">
              <div>
                <strong>{soul.name} Assistant</strong>
                <p>
                  {conversations.find((chat) => chat.id === activeId)?.title ||
                    "New conversation"}
                </p>
              </div>
              <div className="chatbot-status">
            <span className="chatbot-status-dot"></span>

            {!historyLoaded
              ? "Loading conversations..."
              : modelReady
                ? "Local AI model ready"
                : "Local AI model not loaded"}

            <span className="chatbot-private">
              PRIVATE · ON DEVICE
            </span>
          </div>
              {!modelReady && (
            <button
              className="chatbot-load-button"
              onClick={prepareModel}
              disabled={loading}
            >
              {loading ? "Connecting to AI model..." : "✦ Load Offline AI Model"}
            </button>
          )}
            </div>

            <div className="chatbot-messages" ref={messagesRef} onScroll={event => {
              const el = event.currentTarget;
              followBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}>
              {messages.length === 0 && historyLoaded && (
                <div className="chatbot-welcome">
                  <div className="chatbot-welcome-icon">{soul.icon}</div>
                  <h2>Hello! I'm {soul.name}</h2>
                  <p>{soul.greeting}</p>
                </div>
              )}

              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`chat-message ${message.role}`}
                >
                  <span className="chat-message-label">
                    {message.role === "user" ? "YOU" : soul.name}
                  </span>

                  <MessageContent content={message.content} role={message.role} />
                </div>
              ))}

              {loading && (
                <div className="chatbot-thinking">
                  <span className="chatbot-spinner"></span>
                  {progress || "AI is thinking..."}
                </div>
              )}
            </div>

            <div className="chatbot-input-area nexus-smart-composer">
              <div className="nexus-composer-field">
                <textarea
                ref={composerRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={
                  historyLoaded
                    ? `Message ${soul.name}...`
                    : "Loading conversations..."
                }
                disabled={loading || !historyLoaded}
                rows={1}
              />
                <button
                className="chatbot-send"
                onClick={generating ? () => { controllerRef.current?.abort(); setProgress("Stopping…"); } : sendMessage}
                disabled={!generating && (loading || !input.trim() || !historyLoaded)}
                aria-label={generating ? "Stop generating" : "Send message"}
                title={generating ? "Stop generating" : "Send message"}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  {generating ? <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" /> : <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
              </button>
              </div>

              <div className="nexus-smart-tools">
                <SmartModePicker mode={mode} setMode={setMode} disabled={loading} />
                <small>{mode==='offline'?'On-device':mode==='auto'?'Adaptive · may search web':'Tavily · web search'}</small>
              
              </div>
            </div>
          </section>

          {error && <div className="chatbot-error">{error}</div>}

          <p className="chatbot-footer">
            On-device AI
            {lastTiming && <span className="nexus-response-timing"> · {lastTiming.first !== null && `First text: ${lastTiming.first.toFixed(1)}s · `}Total: {lastTiming.total.toFixed(1)}s</span>}
          </p>
        </div>
      </main>
    </div>
  );
}

export default Chatbot;
