"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BACKEND_URL } from "@/config/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogoutButton } from "@/components/logout-button";
import { Send, Sparkles, Loader2 } from "lucide-react";

interface Conversation {
  id: string;
  title: string;
}

interface MessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: { url: string }[];
  followUps?: string[];
}

function parseSources(text: string) {
  const start = "\n<SOURCES>\n";
  const end = "\n</SOURCES>\n";
  const startIndex = text.indexOf(start);
  const endIndex = text.indexOf(end, startIndex + start.length);
  if (startIndex === -1 || endIndex === -1) return null;

  const raw = text.slice(startIndex + start.length, endIndex).trim();
  try {
    return JSON.parse(raw) as { url: string }[];
  } catch {
    return raw
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean)
      .map((url) => ({ url }));
  }
}

function parseResponse(text: string) {
  const followUps = Array.from(text.matchAll(/<question>([\s\S]*?)<\/question>/g), (match) => match[1].trim());
  const sources = parseSources(text) || undefined;
  const cleanedText = text
    .replace(/<FOLLOW_UPS>[\s\S]*?<\/FOLLOW_UPS>/g, "")
    .replace(/\n<SOURCES>[\s\S]*?<\/SOURCES>\n/g, "")
    .trim();
  const answerMatch = cleanedText.match(/<ANSWER>([\s\S]*?)<\/ANSWER>/);
  const answer = answerMatch ? answerMatch[1].trim() : cleanedText;

  return {
    answer,
    sources,
    followUps: followUps.length ? followUps : undefined,
  };
}

function renderMarkdown(text: string) {
  return text.split("\n").flatMap((line, lineIndex) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
    const node = tokens.map((token, index) => {
      if (token.startsWith("**") && token.endsWith("**")) {
        return (
          <strong key={index} className="font-semibold text-white">
            {token.slice(2, -2)}
          </strong>
        );
      }
      if (token.startsWith("*") && token.endsWith("*")) {
        return (
          <em key={index} className="italic text-slate-200">
            {token.slice(1, -1)}
          </em>
        );
      }
      return <span key={index}>{token}</span>;
    });
    return lineIndex === 0 ? node : [<br key={lineIndex} />, ...node];
  });
}

export default function DashboardPage() {
  const [session, setSession] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [prompt, setPrompt] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createClient();

    async function loadDashboard() {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      setSession(session);
      try {
        const response = await fetch(`${BACKEND_URL}/convo/conversations`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!response.ok) return;
        const payload = await response.json();
        setConversations(payload.conversations || []);
      } catch (err) {
        console.error(err);
      }
    }

    loadDashboard();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isSending]);

  const title = selectedConversation
    ? conversations.find((conversation) => conversation.id === selectedConversation)?.title || "Saved search"
    : "New conversation";

  async function sendQuery(query: string, endpoint = "perplexity_ask") {
    if (!query || !session) return;
    if (endpoint === "perplexity_ask/follow_up" && !conversationId) return;

    setError(null);
    const userMessage: MessageItem = {
      id: crypto.randomUUID(),
      role: "user",
      content: query,
    };
    const assistantMessage: MessageItem = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
    };

    setMessages((current) => [...current, userMessage, assistantMessage]);
    setPrompt("");
    setIsSending(true);

    try {
      const response = await fetch(`${BACKEND_URL}/convo/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          query,
          ...(endpoint === "perplexity_ask/follow_up" ? { conversationId } : {}),
        }),
      });

      if (!response.ok || !response.body) {
        const payload = await response.text();
        throw new Error(payload || "Failed to send request");
      }

      const responseConversationId = response.headers.get("x-conversation-id") || response.headers.get("x-conversation-Id");
      if (responseConversationId) setConversationId(responseConversationId);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantText += decoder.decode(value, { stream: true });
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantMessage.id ? { ...message, content: assistantText } : message,
          ),
        );
      }

      const parsed = parseResponse(assistantText);
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantMessage.id
            ? {
                ...message,
                content: parsed.answer,
                sources: parsed.sources,
                followUps: parsed.followUps,
              }
            : message,
        ),
      );
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
      setMessages((current) => current.filter((message) => message.id !== assistantMessage.id));
    } finally {
      setIsSending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await sendQuery(prompt);
  }

  async function handleFollowUp(question: string) {
    await sendQuery(question, "perplexity_ask/follow_up");
  }

  return (
    <div className="min-h-screen w-full bg-[#030405] text-slate-100">
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8">
        <header className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] backdrop-blur-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Perplexity clone</p>
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Search answers, reasoning, and sources in one place.
              </h1>
              <p className="text-sm leading-6 text-slate-400">
                Ask anything, keep the conversation going, and review your recent searches.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-white/10 bg-slate-900/80 px-3 py-2 text-xs uppercase tracking-[0.35em] text-slate-400">
                Dark mode
              </span>
              <LogoutButton />
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-6 xl:grid-cols-[320px_1fr]">
          <aside className="sticky top-5 self-start rounded-[2rem] border border-white/10 bg-slate-950/80 p-5 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.7)]">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500">History</p>
                <p className="text-sm text-slate-400">Recent conversations and quick ideas.</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="rounded-full px-3 py-2 text-xs uppercase tracking-[0.35em]"
                onClick={() => {
                  setSelectedConversation(null);
                  setMessages([]);
                }}
              >
                New
              </Button>
            </div>

            <div className="space-y-3">
              {conversations.length ? (
                conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    onClick={() => setSelectedConversation(conversation.id)}
                    className={`w-full rounded-3xl border px-4 py-4 text-left transition ${
                      selectedConversation === conversation.id
                        ? "border-sky-400/40 bg-slate-900 text-white"
                        : "border-white/5 bg-slate-950/70 text-slate-300 hover:border-white/20 hover:bg-slate-900/80"
                    }`}
                  >
                    <span className="block text-sm font-medium">{conversation.title || "Untitled query"}</span>
                    <span className="mt-1 block text-xs text-slate-500">perplexity.ai style</span>
                  </button>
                ))
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 bg-slate-950/80 p-6 text-sm text-slate-500">
                  Your recent conversations appear here.
                </div>
              )}
            </div>
          </aside>

          <main className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.5)]">
            <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Conversation</p>
                <h2 className="text-2xl font-semibold text-white">{title}</h2>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-900/80 px-3 py-2 text-xs text-slate-300">
                <Sparkles className="h-4 w-4" />
                Search + reasoning
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Responses stream live and update as the assistant thinks.
            </p>

            <div ref={scrollRef} className="mt-6 flex min-h-[55vh] flex-col gap-4 overflow-y-auto pr-2">
              {messages.length === 0 ? (
                <div className="rounded-[2rem] border border-dashed border-white/10 bg-slate-950/80 p-8 text-center text-sm text-slate-500">
                  Start a new search by asking a question below.
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`group rounded-[2rem] px-5 py-4 shadow-inner transition ${
                      message.role === "user"
                        ? "ml-auto max-w-[80%] bg-slate-900 text-slate-100"
                        : "bg-slate-900/70 text-slate-100"
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-slate-500">
                      <span>{message.role === "user" ? "You" : "Perplexity"}</span>
                    </div>
                    <div className="text-sm leading-7 text-slate-100">
                      {message.content ? renderMarkdown(message.content) : message.role === "assistant" && isSending ? "Thinking..." : ""}
                    </div>

                    {message.followUps?.length ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {message.followUps.map((question) => (
                          <button
                            key={question}
                            type="button"
                            onClick={() => handleFollowUp(question)}
                            className="rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs text-sky-300 transition hover:border-sky-400 hover:text-white"
                          >
                            {question}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {message.sources?.length ? (
                      <div className="mt-4 rounded-[1.75rem] border border-slate-800/70 bg-slate-950/80 p-4 text-sm text-slate-400">
                        <p className="mb-3 text-xs uppercase tracking-[0.35em] text-slate-500">Sources</p>
                        <div className="grid gap-2">
                          {message.sources.map((source) => (
                            <a
                              key={source.url}
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-3 text-sm text-sky-300 transition hover:border-sky-400 hover:bg-slate-900"
                            >
                              {source.url}
                            </a>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            <form className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={handleSubmit}>
              <Input
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Ask anything..."
                className="min-w-0 bg-slate-950/80 text-slate-100 placeholder:text-slate-600 focus:border-sky-400/60 focus:bg-slate-950"
              />
              <Button
                type="submit"
                disabled={!prompt.trim() || isSending}
                className="rounded-[2rem] bg-sky-500 px-6 text-sm font-semibold text-white hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <Send className="h-4 w-4" />
                    Send
                  </span>
                )}
              </Button>
            </form>

            {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          </main>
        </div>
      </div>
    </div>
  );
}
