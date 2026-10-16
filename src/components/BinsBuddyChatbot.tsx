"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Bot } from "lucide-react";
import { getBotReply } from "@/lib/bins-chat-engine";
import { QUICK_REPLIES } from "@/data/bins-knowledge";

interface Msg {
  id: number;
  from: "bot" | "user";
  text: string;
  actions?: { label: string; href: string; external?: boolean }[];
}

let idc = 0;
const WELCOME = "Hello! I am the BinS Assistant. Ask me anything about BinS — services, AI agents, BinsERP, pricing and 5-day pilot, projects, or how to start. How can I help you today?";

export default function BinsBuddyChatbot() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: "bot", text: WELCOME }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(true);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, open]);

  const pushUser = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMsgs((m) => [...m, { id: ++idc, from: "user", text: clean }]);
    setTyping(true);
    setTimeout(() => {
      const r = getBotReply(clean);
      setMsgs((m) => [...m, { id: ++idc, from: "bot", text: r.text, actions: r.actions }]);
      setTyping(false);
    }, 600);
  };
  const send = () => { pushUser(input); setInput(""); };
  const toggle = () => { setOpen((o) => !o); setUnread(false); };
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className="fixed z-[70] bottom-[168px] right-4 sm:right-6 flex h-[min(600px,calc(100dvh-220px))] w-[calc(100vw-2rem)] max-w-[392px] flex-col overflow-hidden rounded-3xl border border-[#a0c000]/20 bg-[#060d18] shadow-2xl"
            role="dialog" aria-label="BinS Assistant chat"
          >
            <div className="relative flex items-center gap-3 px-4 py-3.5 border-b border-[#a0c000]/15 bg-[#0a1120]">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#a0c000] via-[#c0e000] to-[#7a9a00]" />
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#a0c000] to-[#7a9a00]">
                <Bot className="h-6 w-6 text-[#04080f]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[15px] text-white leading-tight">BinS Assistant</p>
                <p className="text-[11px] text-[#10B981]">Online · replies instantly</p>
              </div>
              <button onClick={toggle} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close chat">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div ref={boxRef} className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3 bg-[#04080f]">
              {msgs.map((m) => (
                <div key={m.id} className={m.from === "user" ? "flex justify-end gap-2" : "flex justify-start gap-2"}>
                  <div className="max-w-[82%]">
                    <div className={m.from === "user" ? "whitespace-pre-line rounded-2xl rounded-br-md bg-[#a0c000] px-3.5 py-2.5 text-[13.5px] text-[#04080f] font-medium" : "whitespace-pre-line rounded-2xl rounded-bl-md border border-[#a0c000]/15 bg-[#0a1120] px-3.5 py-2.5 text-[13.5px] text-slate-100"}>
                      {m.text}
                    </div>
                    {m.actions && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.actions.map((a) => (
                          <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#a0c000]/30 bg-[#a0c000]/10 px-3 py-1.5 text-[11.5px] font-semibold text-[#c0e000]">
                            {a.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {typing && <div className="text-[12px] text-slate-500">BinS Assistant is typing…</div>}
            </div>
            <div className="border-t border-[#a0c000]/10 bg-[#060d18] px-3 pt-2.5">
              <div className="flex gap-1.5 overflow-x-auto pb-2.5">
                {QUICK_REPLIES.map((q) => (
                  <button key={q} onClick={() => pushUser(q)} className="shrink-0 rounded-full border border-[#a0c000]/25 bg-[#a0c000]/10 px-3 py-1.5 text-[11.5px] font-medium text-[#c0e000]">
                    {q}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pb-3">
                <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }} placeholder="Ask about BinS, BinsERP, pricing..." className="h-11 flex-1 rounded-full border border-[#a0c000]/20 bg-[#0a1120] px-4 text-[13.5px] text-white outline-none" aria-label="Type your message" />
                <button onClick={send} disabled={!input.trim()} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#a0c000] text-[#04080f] disabled:opacity-40" aria-label="Send message">
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button onClick={toggle} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.9 }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.8 }} className="group fixed bottom-[100px] right-6 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#c0e000] via-[#a0c000] to-[#7a9a00] text-[#04080f] shadow-lg" aria-label={open ? "Close chat" : "Open chat"}>
        <span className="pointer-events-none absolute inset-0 rounded-full bg-[#a0c000]/40 animate-[ping_2.5s_ease-out_infinite] motion-reduce:animate-none" aria-hidden="true" />
        <span className="relative">{open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}</span>
        {!open && unread && <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#ef4444] text-[10px] font-bold text-white">1</span>}
      </motion.button>
    </>
  );
}
