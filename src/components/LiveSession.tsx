import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Sparkles, User, Bot, Zap, Clock, Target } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { getTutorResponseStream } from '../services/gemini';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export function LiveSession() {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [isActive, setIsActive] = useState(false);
  const [sessionGoal, setSessionGoal] = useState('');
  const [isGoalSet, setIsGoalSet] = useState(false);
  const [aiTips, setAiTips] = useState<string[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [activityLog, setActivityLog] = useState<{ time: string, text: string }[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      addLog("Session completed! Great work.");
      generateAiTip("The session just ended. What are the key takeaways?");
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isActive, timeLeft]);

  const toggleTimer = async () => {
    if (!isGoalSet) return;
    setIsActive(!isActive);
    addLog(isActive ? "Session paused" : "Session started");
    
    if (!isActive) {
      if (aiTips.length === 0) {
        generateAiTip(`I'm starting a study session on: ${sessionGoal}. Give me a quick motivation tip.`);
      }

      // Log to Firestore
      if (auth.currentUser) {
        try {
          await addDoc(collection(db, 'activity'), {
            userId: auth.currentUser.uid,
            userName: auth.currentUser.displayName || 'Anonymous',
            action: `Started a Live Session: ${sessionGoal}`,
            timestamp: serverTimestamp()
          });
        } catch (error) {
          console.error("Failed to log activity:", error);
        }
      }
    }
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(25 * 60);
    addLog("Session reset");
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const addLog = (text: string) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setActivityLog(prev => [{ time: now, text }, ...prev].slice(0, 10));
  };

  const generateAiTip = async (prompt: string) => {
    setIsAiThinking(true);
    try {
      let fullTip = '';
      const stream = getTutorResponseStream(prompt, []);
      for await (const chunk of stream) {
        if (chunk) fullTip += chunk;
      }
      setAiTips(prev => [fullTip, ...prev].slice(0, 3));
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate AI tip.");
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleSetGoal = () => {
    if (sessionGoal.trim()) {
      setIsGoalSet(true);
      addLog(`Goal set: ${sessionGoal}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col gap-8 pb-8">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-black text-gray-900 flex items-center gap-3">
            <Clock className="w-8 h-8 text-blue-600" />
            Live Study Room
          </h2>
          <p className="text-gray-500">Focus on your goals with real-time AI support.</p>
        </div>
        <div className="flex items-center gap-4 bg-white px-6 py-3 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-sm font-bold text-gray-700">Live Session</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1">
        {/* Main Timer Section */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          <div className="bg-white p-12 rounded-[3rem] shadow-sm border border-gray-100 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gray-50">
              <motion.div 
                className="h-full bg-blue-600"
                initial={{ width: '0%' }}
                animate={{ width: `${((25 * 60 - timeLeft) / (25 * 60)) * 100}%` }}
              />
            </div>

            <div className="text-center space-y-4 mb-12">
              <p className="text-sm font-black text-blue-600 uppercase tracking-widest">Focus Mode</p>
              <h3 className="text-8xl font-black text-gray-900 tabular-nums">{formatTime(timeLeft)}</h3>
              {!isGoalSet ? (
                <div className="flex gap-2 max-w-md mx-auto mt-8">
                  <input 
                    type="text" 
                    placeholder="What are you studying today?"
                    value={sessionGoal}
                    onChange={(e) => setSessionGoal(e.target.value)}
                    className="flex-1 px-6 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
                  />
                  <button 
                    onClick={handleSetGoal}
                    className="px-6 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all"
                  >
                    Set Goal
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 text-gray-500 font-bold">
                  <Target className="w-4 h-4" />
                  <span>{sessionGoal}</span>
                  <button onClick={() => setIsGoalSet(false)} className="text-xs text-blue-600 hover:underline ml-2">Change</button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-6">
              <button 
                onClick={resetTimer}
                className="p-6 bg-gray-50 text-gray-400 rounded-3xl hover:bg-gray-100 transition-all"
              >
                <RotateCcw className="w-8 h-8" />
              </button>
              <button 
                onClick={toggleTimer}
                disabled={!isGoalSet}
                className={cn(
                  "w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-xl disabled:opacity-50",
                  isActive ? "bg-orange-500 text-white" : "bg-blue-600 text-white"
                )}
              >
                {isActive ? <Pause className="w-10 h-10" /> : <Play className="w-10 h-10 ml-1" />}
              </button>
              <button className="p-6 bg-gray-50 text-gray-400 rounded-3xl hover:bg-gray-100 transition-all">
                <Zap className="w-8 h-8" />
              </button>
            </div>
          </div>

          {/* AI Tips Section */}
          <div className="bg-blue-600 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold">Live AI Insights</h3>
              </div>
              
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {aiTips.length > 0 ? (
                    aiTips.map((tip, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white/10 p-4 rounded-2xl border border-white/10 backdrop-blur-sm"
                      >
                        <p className="text-sm leading-relaxed text-blue-50">{tip}</p>
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-blue-200 text-sm italic">
                      Start your session to receive live study tips and insights...
                    </div>
                  )}
                </AnimatePresence>
                {isAiThinking && (
                  <div className="flex items-center gap-2 text-blue-200 text-xs">
                    <Bot className="w-4 h-4 animate-pulse" />
                    <span>AI is analyzing your session...</span>
                  </div>
                )}
              </div>
            </div>
            <Bot className="absolute -right-8 -bottom-8 w-48 h-48 text-white/5 -rotate-12" />
          </div>
        </div>

        {/* Sidebar Activity Section */}
        <div className="flex flex-col gap-8">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex-1 flex flex-col">
            <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Zap className="w-5 h-5 text-orange-500" />
              Live Activity
            </h3>
            <div className="flex-1 space-y-6 overflow-y-auto pr-2">
              {activityLog.map((log, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-1 h-12 bg-gray-100 rounded-full shrink-0" />
                  <div>
                    <p className="text-xs font-black text-gray-400 uppercase">{log.time}</p>
                    <p className="text-sm font-bold text-gray-700">{log.text}</p>
                  </div>
                </div>
              ))}
              {activityLog.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                  <Clock className="w-12 h-12 mb-4" />
                  <p className="text-sm">No activity yet. Start your session!</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-900 p-8 rounded-[2.5rem] text-white shadow-xl">
            <h3 className="text-lg font-bold mb-4">Session Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-sm">Focus Time</span>
                <span className="font-bold">{Math.floor((25 * 60 - timeLeft) / 60)}m</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-sm">Interruptions</span>
                <span className="font-bold">0</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-sm">AI Insights</span>
                <span className="font-bold">{aiTips.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
