import React, { useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import type { AssistantMessage, NailDesignSettings } from '../types/nail.ts';

interface AssistantPanelProps {
  currentSettings: NailDesignSettings;
  onApplySettings: (patch: Partial<NailDesignSettings>) => void;
  onGenerateMyDesign: (prompt: string, settings?: AssistantMessage['suggestedSettings']) => void;
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  currentSettings,
  onApplySettings,
  onGenerateMyDesign,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'Tell me the mood, outfit, or occasion you are designing for. I will remember your current nail shape, length, finish, and colours while we refine the look together.',
      quickPrompts: [
        'Suggest a luxury wedding manicure with pearls',
        'Make my current design shorter for everyday wear',
        'Recommend a warm chrome colour palette',
      ],
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          currentSettings,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError(json.error || 'Could not reach the design assistant right now.');
        return;
      }

      const aiMsg: AssistantMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: json.reply,
        recommendedPrompt: json.recommendedPrompt,
        suggestedSettings: json.suggestedSettings,
        palette: json.palette,
        quickPrompts: json.quickPrompts,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setError('Connection error. Please try sending your message again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#1C171E] rounded-[28px] border border-white/10 overflow-hidden flex flex-col min-h-[560px]">
      {/* Current Context Strip */}
      <div className="px-6 py-4 bg-[#171319] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
            AI Nail Design Assistant
          </h2>
          <p className="text-xs text-[#C4B9C7]">
            Active settings: {currentSettings.length} {currentSettings.shape} ·{' '}
            {currentSettings.finish} · {currentSettings.nailArt.join(', ') || 'Minimal'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-5 h-5 rounded-full border border-white/25"
            style={{ backgroundColor: currentSettings.baseColor }}
            title={`Base ${currentSettings.baseColor}`}
          />
          <span
            className="w-5 h-5 rounded-full border border-white/25"
            style={{ backgroundColor: currentSettings.tipColor }}
            title={`Accent ${currentSettings.tipColor}`}
          />
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[500px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] sm:max-w-[78%] rounded-3xl px-5 py-4 space-y-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#D6B472] text-[#19141B] font-medium'
                  : 'bg-[#251F28] text-[#FAF5F0] border border-white/10'
              }`}
            >
              <p>{msg.content}</p>

              {msg.palette && msg.palette.length > 0 && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {msg.palette.map((sw, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 text-xs text-[#C4B9C7]"
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{ backgroundColor: sw.hex }}
                      />
                      {sw.name}
                    </span>
                  ))}
                </div>
              )}

              {msg.recommendedPrompt && (
                <div className="rounded-2xl bg-[#151117] p-3.5 border border-[#D6B472]/35 space-y-3">
                  <p className="text-xs font-medium text-[#D6B472]">Ready-to-generate prompt</p>
                  <p className="text-xs text-[#FAF5F0] leading-relaxed">
                    {msg.recommendedPrompt}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onGenerateMyDesign(msg.recommendedPrompt!, msg.suggestedSettings)
                      }
                      className="min-h-[38px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#E1C386] cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate My Design
                    </button>
                    {msg.suggestedSettings && (
                      <button
                        type="button"
                        onClick={() =>
                          onApplySettings({
                            ...msg.suggestedSettings,
                            prompt: msg.recommendedPrompt!,
                          })
                        }
                        className="min-h-[38px] px-4 rounded-full bg-[#2B2028] text-[#FAF5F0] border border-white/15 text-xs font-medium hover:border-[#F7DCE5] cursor-pointer whitespace-nowrap"
                      >
                        Apply Settings
                      </button>
                    )}
                  </div>
                </div>
              )}

              {msg.quickPrompts && msg.quickPrompts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.quickPrompts.map((qp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="min-h-[34px] px-3 rounded-full bg-[#151117] border border-white/12 text-xs text-[#C4B9C7] hover:border-[#D6B472] hover:text-[#FAF5F0] transition-colors cursor-pointer text-left"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#C4B9C7] px-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#D6B472]" />
            Designing ideas...
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[#2B2028] border border-[#E8B9C9]/35 px-4 py-3 text-xs text-[#F7DCE5]">
            {error}
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-4 border-t border-white/10 bg-[#171319] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your dream nails, mood, or tweaks..."
          className="flex-1 min-h-[46px] px-4 rounded-full bg-[#251F28] border border-white/12 text-sm text-[#FAF5F0] placeholder:text-[#9A8E9D] focus:border-[#D6B472] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="min-w-[46px] min-h-[46px] rounded-full bg-[#D6B472] text-[#19141B] flex items-center justify-center hover:bg-[#E1C386] disabled:opacity-45 transition-colors shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
