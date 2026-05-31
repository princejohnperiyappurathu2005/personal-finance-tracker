import { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Trash2, Bot, User as UserIcon, MessageSquare } from 'lucide-react';
import { ChatMessage } from '../types';

interface AssistantProps {
  token: string;
}

const PRESET_PROMPTS = [
  'how much did i spend on food this month',
  'what bill is due next',
  'where am i wasting money',
  'can i afford a laptop worth 50000',
  'create a student budget for me',
  'what should i improve financially',
];

export default function Assistant({ token }: AssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchChats();
  }, [token]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchChats = async () => {
    try {
      const res = await fetch('/api/chats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error('Error fetching chat history', err);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;
    setSending(true);

    // Optimistically push user message to UI
    const tempUserMsg: ChatMessage = {
      id: 'temp_user',
      userId: 'user_prince',
      role: 'user',
      content: textToSend,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setInput('');

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: textToSend }),
      });

      if (res.ok) {
        const data = await res.json();
        const tempAssistantMsg: ChatMessage = {
          id: 'temp_ai_' + Date.now(),
          userId: 'user_prince',
          role: 'assistant',
          content: data.response,
          timestamp: new Date().toISOString(),
        };
        
        // Optimistically update UI messages state instantly
        setMessages((prev) => {
          // Remove temporary placeholder
          const filtered = prev.filter((m) => m.id !== 'temp_user');
          const realUserMsg: ChatMessage = {
            id: 'user_' + Date.now(),
            userId: 'user_prince',
            role: 'user',
            content: textToSend,
            timestamp: new Date().toISOString(),
          };
          return [...filtered, realUserMsg, tempAssistantMsg];
        });

        // Trigger safe database synchronization in background after a slight delay
        setTimeout(() => {
          fetchChats();
        }, 1200);
      } else {
        const errData = await res.json();
        throw new Error(errData.error || 'AI Failed');
      }
    } catch (err) {
      const errMsgs: ChatMessage = {
        id: 'err_ai_' + Date.now(),
        userId: 'user_prince',
        role: 'assistant',
        content: 'Error: Failed to obtain response from our financial server. Verify process.env.GEMINI_API_KEY.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsgs]);
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear your conversation history?')) return;
    try {
      const res = await fetch('/api/chats', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to clear chats', err);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 h-[calc(100vh-180px)] animate-fadeIn" id="assistant-module">
      
      {/* 1. LEFT SIDE presets */}
      <div className="lg:col-span-1 bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex flex-col justify-between h-full overflow-y-auto">
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
            <Sparkles className="text-indigo-600" size={17} />
            <span className="font-sans font-bold text-slate-900 text-sm">Suggested Questions</span>
          </div>
          <p className="text-slate-500 text-[11px] leading-relaxed">
            Click any prompt to instantly test the AI Financial Assistant's context mapping with real database records.
          </p>
          <div className="flex flex-col gap-2">
            {PRESET_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSendMessage(prompt)}
                disabled={sending}
                className="text-left px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-700 text-xs font-medium rounded-xl border border-slate-100 transition hover:border-slate-200"
              >
                "{prompt}"
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          className="mt-6 w-full text-center py-2 border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-100 text-slate-500 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
        >
          <Trash2 size={13} /> Delete Chat History
        </button>
      </div>

      {/* 2. CHAT STREAM BOX */}
      <div className="lg:col-span-3 bg-white border border-slate-100 rounded-2xl shadow-sm flex flex-col justify-between h-full overflow-hidden">
        
        {/* Header toolbar */}
        <div className="px-6 py-4 border-b border-light-200 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg">
              <Bot size={16} />
            </div>
            <div>
              <span className="font-sans font-bold text-slate-900 text-sm">FinAI Coach Session</span>
              <p className="text-[10px] text-slate-400 mt-0.5">Powered by Google Gemini 3.5 Flash</p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase tracking-wider">
            Context Sync Online
          </span>
        </div>

        {/* Message Panel */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <MessageSquare size={36} className="text-slate-300 mb-3" />
              <p className="text-xs font-semibold text-slate-500">Your AI chat session ledger is pristine.</p>
              <p className="text-[10px] text-slate-400 mt-1">Tap a preset on the left or type below to kickstart!</p>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={m.id || idx}
                className={`flex gap-3.5 items-start ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
                id={`chat-msg-${idx}`}
              >
                <div className={`p-2 rounded-xl shrink-0 ${m.role === 'user' ? 'bg-slate-900 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                  {m.role === 'user' ? <UserIcon size={14} /> : <Bot size={14} />}
                </div>

                <div className={`max-w-[80%] p-4 rounded-2xl ${
                  m.role === 'user' ? 'bg-slate-900 text-white font-medium text-xs' : 'bg-slate-50 border border-slate-100 text-slate-800 text-xs leading-relaxed space-y-2'
                }`}>
                  <div className="whitespace-pre-wrap select-text markdown-body">
                    {m.content}
                  </div>
                  <span className={`block text-[9px] mt-1.5 ${m.role === 'user' ? 'text-slate-400 text-right' : 'text-slate-400'}`}>
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex gap-3.5 items-start">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Bot size={14} />
              </div>
              <div className="bg-slate-50 border border-slate-100 px-4 py-3 rounded-2xl text-[11px] text-slate-500 font-medium flex items-center gap-1.5 animate-pulse">
                <Sparkles size={11} className="text-yellow-600 animate-spin" />
                Coach calculations ongoing...
              </div>
            </div>
          )}
          <div ref={scrollRef}></div>
        </div>

        {/* Input box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="p-4 border-t border-slate-100 flex gap-3 bg-slate-50/20"
        >
          <input
            type="text"
            required
            disabled={sending}
            placeholder="Ask your assistant anything. e.g. 'can i afford a bike under 1 lakh?'"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-white border border-slate-200 pl-4 pr-10 py-3 rounded-xl text-xs font-sans placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="p-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition flex items-center justify-center"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
