import React, { useState } from 'react';
import { Image as ImageIcon, Sparkles, Download, Loader2, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { generateEducationalImage } from '../services/gemini';
import { cn } from '../lib/utils';

export function AiVisualizer() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<{ prompt: string, url: string }[]>([]);

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const url = await generateEducationalImage(prompt);
      setImageUrl(url);
      setHistory(prev => [{ prompt, url }, ...prev].slice(0, 4));
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate image. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const downloadImage = () => {
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `the-slover-visual-${prompt.replace(/\s+/g, '-').toLowerCase()}.png`;
    link.click();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-black text-gray-900 flex items-center gap-3">
          <ImageIcon className="w-8 h-8 text-purple-600" />
          AI Visualizer
        </h2>
        <p className="text-gray-500">Visualize complex concepts, diagrams, and illustrations instantly.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Section */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              Generate Visual
            </h3>
            <div className="space-y-4">
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., A detailed diagram of a plant cell with labels..."
                  className="w-full p-4 bg-gray-50 border-none rounded-2xl resize-none focus:ring-2 focus:ring-purple-500 outline-none text-sm min-h-[120px] leading-relaxed"
                />
              </div>
              <button
                onClick={handleGenerate}
                disabled={isLoading || !prompt.trim()}
                className="w-full py-4 bg-purple-600 text-white rounded-2xl font-bold hover:bg-purple-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Visualizing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-5 h-5" />
                    Generate
                  </>
                )}
              </button>
            </div>
          </div>

          {/* History */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold mb-4">Recent Visuals</h3>
            <div className="grid grid-cols-2 gap-3">
              {history.map((item, i) => (
                <button 
                  key={i} 
                  onClick={() => setImageUrl(item.url)}
                  className="group relative aspect-square rounded-xl overflow-hidden border border-gray-100 hover:border-purple-300 transition-all"
                >
                  <img src={item.url} alt={item.prompt} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Search className="w-5 h-5 text-white" />
                  </div>
                </button>
              ))}
              {history.length === 0 && (
                <div className="col-span-2 py-8 text-center text-gray-400 text-sm italic">
                  No history yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Display Section */}
        <div className="lg:col-span-2">
          <div className="bg-white p-4 rounded-[3rem] shadow-sm border border-gray-100 h-[600px] flex flex-col items-center justify-center relative overflow-hidden group">
            {imageUrl ? (
              <>
                <img 
                  src={imageUrl} 
                  alt={prompt} 
                  className="w-full h-full object-contain rounded-[2.5rem]"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute bottom-8 right-8 flex gap-2 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={downloadImage}
                    className="p-4 bg-white/90 backdrop-blur-sm text-gray-800 rounded-2xl shadow-xl hover:bg-white transition-all flex items-center gap-2 font-bold text-sm"
                  >
                    <Download className="w-5 h-5" />
                    Download
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center space-y-4 p-12">
                <div className="w-24 h-24 bg-purple-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                  <ImageIcon className="w-12 h-12 text-purple-300" />
                </div>
                <h4 className="text-2xl font-black text-gray-900">Your Visual Awaits</h4>
                <p className="text-gray-500 max-w-sm mx-auto">Enter a prompt to generate a high-quality educational illustration or diagram.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
