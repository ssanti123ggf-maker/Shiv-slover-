import React, { useState } from 'react';
import { BookOpen, Sparkles, Loader2, Copy, Check, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { summarizeNotes } from '../services/gemini';
import { cn } from '../lib/utils';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export function SmartNotes() {
  const [notes, setNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSummarize = async () => {
    if (!notes.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const result = await summarizeNotes(notes);
      setSummary(result);
      toast.success("Notes summarized successfully!");
    } catch (error) {
      console.error(error);
      setSummary("Error: Failed to summarize notes. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) {
      toast.error("Please sign in to save to your library.");
      return;
    }
    if (!summary || isSaving) return;

    setIsSaving(true);
    try {
      await addDoc(collection(db, 'library'), {
        userId: auth.currentUser.uid,
        title: notes.slice(0, 30) + (notes.length > 30 ? '...' : ''),
        type: 'Notes',
        content: summary,
        items: `${summary.split(' ').length} words`,
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'activity'), {
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Anonymous',
        action: 'Summarized Lecture Notes',
        timestamp: serverTimestamp()
      });

      toast.success("Saved to library!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearAll = () => {
    setNotes('');
    setSummary('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-black text-gray-900 flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-blue-600" />
          Smart Notes
        </h2>
        <p className="text-gray-500">Paste your lecture notes or textbook excerpts to get an AI-powered summary.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="flex flex-col gap-4">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[500px]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">Your Notes</h3>
              <button 
                onClick={clearAll}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                title="Clear all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste your notes here..."
              className="flex-1 w-full p-4 bg-gray-50 border-none rounded-2xl resize-none focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm leading-relaxed"
            />
            <button
              onClick={handleSummarize}
              disabled={isLoading || !notes.trim()}
              className="mt-4 w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Summarizing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Summarize Notes
                </>
              )}
            </button>
          </div>
        </div>

        {/* Output Section */}
        <div className="flex flex-col gap-4">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[500px] overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">AI Summary</h3>
              <div className="flex items-center gap-2">
                {summary && (
                  <>
                    <button 
                      onClick={handleSave}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-all disabled:opacity-50"
                    >
                      <Save className="w-3 h-3" />
                      {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button 
                      onClick={copyToClipboard}
                      className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-100 transition-all"
                    >
                      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </>
                )}
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2">
              {summary ? (
                <div className="prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-li:text-gray-700">
                  <ReactMarkdown>{summary}</ReactMarkdown>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
                    <Sparkles className="w-8 h-8 text-blue-400" />
                  </div>
                  <p className="text-gray-400 text-sm">Your AI-generated summary will appear here once you click "Summarize Notes".</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
