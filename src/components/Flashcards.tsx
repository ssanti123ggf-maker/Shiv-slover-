import React, { useState } from 'react';
import { Brain, RefreshCw, ChevronLeft, ChevronRight, Plus, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { generateFlashcards } from '../services/gemini';
import { cn } from '../lib/utils';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface Flashcard {
  front: string;
  back: string;
}

export function Flashcards() {
  const [topic, setTopic] = useState('');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim() || isLoading) return;
    setIsLoading(true);
    try {
      const newCards = await generateFlashcards(topic);
      setCards(newCards);
      setCurrentIndex(0);
      setIsFlipped(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate flashcards. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) {
      toast.error("Please sign in to save to your library.");
      return;
    }
    if (cards.length === 0 || isSaving) return;

    setIsSaving(true);
    try {
      await addDoc(collection(db, 'library'), {
        userId: auth.currentUser.uid,
        title: topic || 'Untitled Flashcards',
        type: 'Flashcards',
        content: JSON.stringify(cards),
        items: `${cards.length} cards`,
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'activity'), {
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Anonymous',
        action: `Generated ${cards.length} Flashcards`,
        timestamp: serverTimestamp()
      });

      toast.success("Flashcards saved to library!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const nextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % cards.length);
    }, 150);
  };

  const prevCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    }, 150);
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Brain className="w-6 h-6 text-purple-600" />
          Flashcard Generator
        </h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter a topic (e.g., Photosynthesis, Civil War)"
            className="flex-1 px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-sm"
          />
          <button
            onClick={handleGenerate}
            disabled={isLoading || !topic.trim()}
            className="px-6 py-2 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Generate
          </button>
        </div>
      </div>

      {cards.length > 0 && (
        <div className="flex-1 flex flex-col items-center justify-center space-y-8">
          <div 
            className="relative w-full max-w-md aspect-[3/2] cursor-pointer perspective-1000"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <motion.div
              className="w-full h-full relative preserve-3d transition-transform duration-500"
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden bg-white border-2 border-purple-100 rounded-3xl p-8 flex items-center justify-center text-center shadow-xl">
                <p className="text-xl font-semibold text-gray-800">{cards[currentIndex].front}</p>
                <div className="absolute bottom-4 text-xs text-gray-400 uppercase tracking-widest">Question</div>
              </div>

              {/* Back */}
              <div 
                className="absolute inset-0 backface-hidden bg-purple-600 rounded-3xl p-8 flex items-center justify-center text-center shadow-xl"
                style={{ transform: 'rotateY(180deg)' }}
              >
                <p className="text-xl font-medium text-white">{cards[currentIndex].back}</p>
                <div className="absolute bottom-4 text-xs text-purple-200 uppercase tracking-widest">Answer</div>
              </div>
            </motion.div>
          </div>

          <div className="flex items-center gap-8">
            <button 
              onClick={prevCard}
              className="p-3 bg-white rounded-full shadow-md border border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-gray-600" />
            </button>
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm font-medium text-gray-500">
                {currentIndex + 1} / {cards.length}
              </span>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-3 py-1 bg-purple-50 text-purple-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-purple-100 transition-all disabled:opacity-50"
              >
                <Save className="w-3 h-3" />
                {isSaving ? 'Saving...' : 'Save Set'}
              </button>
            </div>
            <button 
              onClick={nextCard}
              className="p-3 bg-white rounded-full shadow-md border border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <ChevronRight className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
