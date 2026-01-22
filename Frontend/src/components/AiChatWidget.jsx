import { useEffect, useRef, useState } from "react";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api"; // ✅ change if needed

export default function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi 👋 I’m Buddy AI. Ask me about spending, limits, savings goals, or transactions.",
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [messages, open]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;

    // ✅ push user message first
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");

    try {
      setLoading(true);

      const token = localStorage.getItem("access");

      if (!token) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "❌ You are not logged in. Please login first.",
          },
        ]);
        return;
      }

      // ✅ Call your Django AI Chat API (question + transactions)
      const res = await axios.post(
        `${API_BASE}/ai/chat/`,
        { question: text },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const reply = res.data?.reply || "✅ I didn’t get a reply from backend.";

      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            err?.response?.data?.message ||
            err?.response?.data?.detail ||
            "❌ AI failed. Check backend is running and /api/ai/chat/ exists.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 shadow-xl hover:opacity-90 transition flex items-center justify-center text-white text-xl"
        title="Buddy AI"
      >
        💬
      </button>

      {/* Chat Box */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[360px] max-w-[92vw] rounded-3xl border border-white/10 bg-[#0A0F2A]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <div className="text-white font-semibold">Buddy AI Assistant</div>
              <div className="text-white/50 text-xs">
                Ask anything about spending & limits
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-white/70 hover:text-white text-lg"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="h-[320px] overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2 rounded-2xl text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                      : "bg-white/10 text-white/90 border border-white/10"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="max-w-[85%] px-4 py-2 rounded-2xl text-sm bg-white/10 text-white/70 border border-white/10">
                  Typing...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Ask something..."
              className="flex-1 px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition text-white"
            />

            <button
              onClick={sendMessage}
              disabled={loading}
              className="px-4 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-blue-500 font-medium hover:opacity-90 transition disabled:opacity-60"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
