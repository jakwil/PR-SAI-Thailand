import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Volume2,
  VolumeX,
  Bot,
  Loader2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { ChatMessage, AppData } from '../types';

interface AIChatbotWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
  welcomeMessage?: string;
  appData?: AppData;
}

export const AIChatbotWidget: React.FC<AIChatbotWidgetProps> = ({
  isOpen,
  onToggle,
  externalPrompt,
  onClearExternalPrompt,
  welcomeMessage,
  appData,
}) => {
  const defaultGreeting =
    welcomeMessage ||
    'สวัสดีครับ/ค่ะ ยินดีต้อนรับสู่ PR - SAI Thailand! ผม/ดิฉันคือผู้ช่วย AI ประชาสัมพันธ์องค์กร พร้อมให้ข้อมูลภารกิจการตรวจเงินแผ่นดิน สื่อประชาสัมพันธ์ และรายงานข้อเท็จจริงสถานการณ์อาคาร สตง. ทรุดตัว สอบถามเรื่องใดได้เลยครับ/ค่ะ';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: defaultGreeting,
      timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const quickPrompts = [
    'รายงานสถานการณ์อาคาร สตง. ทรุดตัว',
    'ขอรับการสนับสนุนสื่อประชาสัมพันธ์อย่างไร?',
    'ภารกิจหลักของ สตง. มีอะไรบ้าง?',
    'ช่องทางแจ้งเบาะแสเงินแผ่นดิน',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (externalPrompt) {
      if (!isOpen) onToggle();
      handleSendMessage(externalPrompt);
      if (onClearExternalPrompt) onClearExternalPrompt();
    }
  }, [externalPrompt]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSendMessage = async (userText: string) => {
    const text = userText.trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          contextData: appData
            ? {
                knowledgeBase: (appData.knowledgeBase || []).slice(0, 30),
                publishedWorks: (appData.publishedWorks || []).slice(0, 20),
                incidentTimeline: (appData.incidentTimeline || []).slice(0, 20),
              }
            : undefined,
        }),
      });

      const data = await res.json();
      const botReply =
        data.reply ||
        'ขออภัยครับ/ค่ะ ไม่สามารถเชื่อมต่อระบบประมวลผลข้อมูลได้ในขณะนี้ กรุณาสอบถามข้อมูลทางสายด่วน สตง. 1730 ครับ';

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: botReply,
        timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Chat error', err);
      const fallbackMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: 'ขออภัยครับ/ค่ะ ระบบ AI กำลังปรับปรุงคลังข้อมูลชั่วคราว ท่านสามารถติดตามข่าวสารได้จากหน้าเว็บไซต์ หรือติดต่อสายด่วน 1730 ครับ/ค่ะ',
        timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayVoice = async (msgId: string, text: string) => {
    if (speakingMessageId === msgId) {
      if (audioRef.current) audioRef.current.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingMessageId(null);
      return;
    }

    if (audioRef.current) audioRef.current.pause();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setSpeakingMessageId(msgId);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (res.ok) {
        const { audio } = await res.json();
        if (audio) {
          const audioUrl = `data:audio/wav;base64,${audio}`;
          const sound = new Audio(audioUrl);
          audioRef.current = sound;
          sound.onended = () => setSpeakingMessageId(null);
          sound.onerror = () => fallbackWebSpeech(text, msgId);
          await sound.play();
          return;
        }
      }
      fallbackWebSpeech(text, msgId);
    } catch {
      fallbackWebSpeech(text, msgId);
    }
  };

  const fallbackWebSpeech = (text: string, msgId: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeakingMessageId(null);
      return;
    }

    const clean = text.replace(/[*#_`]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'th-TH';
    utterance.rate = 1.0;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const thaiVoice = voices.find((v) => v.lang.includes('th') || v.lang.includes('TH'));
    if (thaiVoice) {
      utterance.voice = thaiVoice;
    }

    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    window.speechSynthesis.speak(utterance);
  };

  return (
    <>
      {/* Quiet Neutral Floating Button without glow */}
      {!isOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[70] select-none">
          <button
            type="button"
            onClick={onToggle}
            className="w-11 h-11 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-default)] text-[var(--ink-heading)] hover:border-[var(--ink-secondary)] flex items-center justify-center transition-colors cursor-pointer"
            title="คุยกับผู้ช่วย AI ประชาสัมพันธ์องค์กร (พร้อมตอบทุกคำถาม 24 ชม.)"
            aria-label="เปิดแชทผู้ช่วย AI ประชาสัมพันธ์ สตง."
          >
            <Bot className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>
      )}

      {/* Clean Solid Opaque Chat Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="AI ประชาสัมพันธ์ PR - SAI Thailand"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[70] w-[calc(100vw-32px)] max-w-[380px] h-[480px] max-h-[75vh] dialog-surface flex flex-col overflow-hidden animate-fadeIn"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-default)] bg-[var(--surface-bg)] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[var(--surface-alt)] border border-[var(--border-default)] flex items-center justify-center text-[var(--ink-heading)] shrink-0">
                <Bot className="w-4 h-4 stroke-[1.5]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-medium text-[var(--ink-heading)] truncate flex items-center gap-2">
                  <span>AI ประชาสัมพันธ์</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] dark:bg-[#4ADE80] shrink-0" aria-hidden="true" />
                </h3>
                <p className="text-[13px] text-[var(--ink-secondary)] truncate">PR - SAI Thailand</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: 'welcome',
                      role: 'assistant',
                      text: defaultGreeting,
                      timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
                    },
                  ])
                }
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                title="ล้างการสนทนา"
                aria-label="ล้างการสนทนา"
              >
                <RotateCcw className="w-4 h-4 stroke-[1.5]" />
              </button>
              <button
                type="button"
                onClick={onToggle}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                title="ย่อหน้าต่าง"
                aria-label="ย่อหน้าต่าง"
              >
                <Minimize2 className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>
          </div>

          {/* Quick Prompts */}
          <div className="px-4 py-2 border-b border-[var(--border-default)] bg-[var(--surface-alt)] overflow-x-auto flex items-center gap-3 no-scrollbar shrink-0">
            {quickPrompts.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(q)}
                className="text-[13px] text-[var(--ink-body)] hover:text-[var(--ink-heading)] underline-offset-4 hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--surface-bg)] text-left">
            {messages.map((msg) => {
              const isAssistant = msg.role === 'assistant';
              const isSpeaking = speakingMessageId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-[8px] px-3.5 py-2.5 text-[14px] leading-[1.65] ${
                      isAssistant
                        ? 'bg-[var(--surface-alt)] text-[var(--ink-body)]'
                        : 'bg-[var(--accent-blue)] text-white'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>

                  <div className="flex items-center gap-3 mt-1 px-0.5 text-[13px] text-[var(--ink-secondary)]">
                    <span>{msg.timestamp}</span>
                    {isAssistant && (
                      <button
                        type="button"
                        onClick={() => handlePlayVoice(msg.id, msg.text)}
                        className={`inline-flex items-center gap-1 hover:text-[var(--ink-heading)] transition-colors cursor-pointer ${
                          isSpeaking ? 'text-[var(--accent-blue)] font-medium' : ''
                        }`}
                        title={isSpeaking ? 'หยุดเสียง' : 'ฟังเสียงบรรยายไทยสมจริง'}
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 stroke-[1.5]" />
                            <span>กำลังพูด...</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 stroke-[1.5]" />
                            <span>ฟังเสียง</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-[13px] text-[var(--ink-secondary)]">
                <Loader2 className="w-4 h-4 stroke-[1.5] animate-spin" />
                <span>กำลังค้นหาข้อมูล...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="p-3 bg-[var(--surface-bg)] border-t border-[var(--border-default)] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="พิมพ์คำถามถึง PR สตง...."
              className="input-clean flex-1"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="btn-primary !px-3 shrink-0"
              title="ส่งข้อความ"
              aria-label="ส่งข้อความ"
            >
              <Send className="w-4 h-4 stroke-[1.5]" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
