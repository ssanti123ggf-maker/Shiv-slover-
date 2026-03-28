import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2, ExternalLink, Search } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { getTutorResponseStream, getSearchResponseStream } from '../services/gemini';
import { cn } from '../lib/utils';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  groundingLinks?: { uri: string, title: string }[];
}

interface TutorChatProps {
  mode?: 'tutor' | 'search';
}

export function TutorChat({ mode = 'tutor' }: TutorChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    { 
      role: 'assistant', 
      text: mode === 'search' 
        ? "Hi! I'm your The slover Search Assistant. Ask me anything and I'll find the most up-to-date information for you." 
        : "Hi! I'm your The slover Tutor. What would you like to learn about today?" 
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));
      
      // Add a placeholder for the assistant response
      setMessages(prev => [...prev, { role: 'assistant', text: '' }]);
      
      let fullResponse = '';
      let links: { uri: string, title: string }[] = [];
      const stream = mode === 'search' 
        ? getSearchResponseStream(userMsg, history)
        : getTutorResponseStream(userMsg, history);
      
      for await (const chunk of stream) {
        if (chunk.text) {
          fullResponse += chunk.text;
        }
        if (chunk.groundingChunks) {
          chunk.groundingChunks.forEach((gc: any) => {
            if (gc.web?.uri && gc.web?.title) {
              if (!links.some(l => l.uri === gc.web.uri)) {
                links.push({ uri: gc.web.uri, title: gc.web.title });
              }
            }
          });
        }
        
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].text = fullResponse;
          newMessages[newMessages.length - 1].groundingLinks = links.length > 0 ? links : undefined;
          return newMessages;
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to connect to the tutor. Please try again.");
      setMessages(prev => [...prev, { role: 'assistant', text: "Error: Failed to connect to the tutor. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-4 border-bottom border-gray-100 bg-gray-50/50">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          {mode === 'search' ? <Search className="w-5 h-5 text-blue-600" /> : <Bot className="w-5 h-5 text-blue-600" />}
          {mode === 'search' ? 'Web Search' : 'AI Tutor'}
        </h2>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex gap-3", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
              msg.role === 'user' ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-600"
            )}>
              {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            <div className={cn(
              "max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed",
              msg.role === 'user' 
                ? "bg-blue-600 text-white rounded-tr-none" 
                : "bg-gray-100 text-gray-800 rounded-tl-none"
            )}>
              <div className="prose prose-sm max-w-none prose-p:leading-relaxed">
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              </div>
              {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Sources</p>
                  <div className="flex flex-wrap gap-2">
                    {msg.groundingLinks.map((link, idx) => (
                      <a 
                        key={idx} 
                        href={link.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded-lg text-[10px] font-bold text-blue-600 hover:border-blue-300 transition-all"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {link.title.length > 20 ? link.title.substring(0, 20) + '...' : link.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">
              <Bot className="w-5 h-5 animate-pulse" />
            </div>
            <div className="bg-gray-100 p-3 rounded-2xl rounded-tl-none">
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-100">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask me anything..."
            className="w-full pl-4 pr-12 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
