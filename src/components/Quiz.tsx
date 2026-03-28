import React, { useState } from 'react';
import { ClipboardCheck, CheckCircle2, XCircle, Loader2, Trophy, Save } from 'lucide-react';
import { toast } from 'sonner';
import { generateQuiz } from '../services/gemini';
import { cn } from '../lib/utils';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface Question {
  question: string;
  options: string[];
  correctAnswer: number;
}

export function Quiz() {
  const [topic, setTopic] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim() || isLoading) return;
    setIsLoading(true);
    try {
      const newQuestions = await generateQuiz(topic);
      setQuestions(newQuestions);
      setCurrentIndex(0);
      setSelectedOption(null);
      setScore(0);
      setShowResult(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate quiz. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) {
      toast.error("Please sign in to save to your library.");
      return;
    }
    if (questions.length === 0 || isSaving) return;

    setIsSaving(true);
    try {
      await addDoc(collection(db, 'library'), {
        userId: auth.currentUser.uid,
        title: topic || 'Untitled Quiz',
        type: 'Quiz',
        content: JSON.stringify(questions),
        items: `${questions.length} questions`,
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'activity'), {
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Anonymous',
        action: `Completed ${topic} Quiz`,
        timestamp: serverTimestamp()
      });

      toast.success("Quiz saved to library!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOptionSelect = (index: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(index);
    if (index === questions[currentIndex].correctAnswer) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
    } else {
      setShowResult(true);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-green-600" />
          Quiz Builder
        </h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic for quiz..."
            className="flex-1 px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-sm"
          />
          <button
            onClick={handleGenerate}
            disabled={isLoading || !topic.trim()}
            className="px-6 py-2 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Start Quiz"}
          </button>
        </div>
      </div>

      {questions.length > 0 && !showResult && (
        <div className="flex-1 bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-center mb-8">
            <span className="text-sm font-semibold text-green-600 uppercase tracking-wider">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <div className="h-2 w-32 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-500 transition-all duration-300" 
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          <h3 className="text-xl font-bold text-gray-800 mb-8 leading-tight">
            {questions[currentIndex].question}
          </h3>

          <div className="grid gap-4 flex-1">
            {questions[currentIndex].options.map((option, i) => {
              const isSelected = selectedOption === i;
              const isCorrect = i === questions[currentIndex].correctAnswer;
              const showCorrect = selectedOption !== null && isCorrect;
              const showWrong = isSelected && !isCorrect;

              return (
                <button
                  key={i}
                  onClick={() => handleOptionSelect(i)}
                  disabled={selectedOption !== null}
                  className={cn(
                    "p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between group",
                    selectedOption === null 
                      ? "border-gray-100 hover:border-green-200 hover:bg-green-50" 
                      : showCorrect 
                        ? "border-green-500 bg-green-50" 
                        : showWrong 
                          ? "border-red-500 bg-red-50" 
                          : "border-gray-50 opacity-50"
                  )}
                >
                  <span className={cn(
                    "font-medium",
                    selectedOption === null ? "text-gray-700" : showCorrect ? "text-green-700" : showWrong ? "text-red-700" : "text-gray-400"
                  )}>
                    {option}
                  </span>
                  {showCorrect && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                  {showWrong && <XCircle className="w-5 h-5 text-red-600" />}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <button
              onClick={nextQuestion}
              className="mt-8 w-full py-4 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition-colors"
            >
              {currentIndex + 1 === questions.length ? "Finish Quiz" : "Next Question"}
            </button>
          )}
        </div>
      )}

      {showResult && (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
          <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center">
            <Trophy className="w-12 h-12 text-yellow-600" />
          </div>
          <div>
            <h2 className="text-3xl font-black text-gray-900">Quiz Complete!</h2>
            <p className="text-gray-500 mt-2">You scored {score} out of {questions.length}</p>
          </div>
          <div className="text-5xl font-black text-green-600">
            {Math.round((score / questions.length) * 100)}%
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => setQuestions([])}
              className="px-8 py-3 bg-gray-100 text-gray-700 rounded-2xl font-bold hover:bg-gray-200 transition-colors"
            >
              Try Another Topic
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-8 py-3 bg-green-600 text-white rounded-2xl font-bold hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {isSaving ? 'Saving...' : 'Save to Library'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
