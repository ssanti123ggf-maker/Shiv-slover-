import React, { useState } from 'react';
import { Sparkles, Target, Calendar, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { generateStudyPlan } from '../services/gemini';
import { cn } from '../lib/utils';

interface Milestone {
  task: string;
  duration: string;
}

interface StudyPlan {
  title: string;
  summary: string;
  milestones: Milestone[];
}

export function PersonalAI() {
  const [goals, setGoals] = useState('');
  const [level, setLevel] = useState('Intermediate');
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleCreatePlan = async () => {
    if (!goals.trim() || isLoading) return;
    setIsLoading(true);
    try {
      const newPlan = await generateStudyPlan(goals, level);
      setPlan(newPlan);
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate study plan. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-gray-900">Personal AI Assistant</h2>
            <p className="text-gray-500">Let's build your custom learning path.</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">What are your learning goals?</label>
            <textarea
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="e.g., I want to master React and build a portfolio project in 4 weeks."
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm min-h-[100px] resize-none"
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-bold text-gray-700 mb-2">Current Level</label>
              <select 
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm appearance-none"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={handleCreatePlan}
                disabled={isLoading || !goals.trim()}
                className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Target className="w-5 h-5" />}
                Generate Plan
              </button>
            </div>
          </div>
        </div>
      </div>

      {plan && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-indigo-600 p-8 rounded-3xl text-white shadow-xl">
            <h3 className="text-2xl font-black mb-2">{plan.title}</h3>
            <p className="text-indigo-100 leading-relaxed">{plan.summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
              <h4 className="text-lg font-bold mb-6 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                Study Milestones
              </h4>
              <div className="space-y-6">
                {plan.milestones.map((m, i) => (
                  <div key={i} className="flex gap-4 group">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 border-2 border-indigo-100 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:border-indigo-600 transition-all">
                        <span className="text-xs font-bold text-indigo-600 group-hover:text-white">{i + 1}</span>
                      </div>
                      {i < plan.milestones.length - 1 && (
                        <div className="w-0.5 h-full bg-indigo-50 my-1" />
                      )}
                    </div>
                    <div className="pb-6">
                      <p className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{m.task}</p>
                      <p className="text-sm text-gray-500">{m.duration}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                <h4 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  AI Recommendations
                </h4>
                <ul className="space-y-3">
                  {[
                    "Focus on practical projects over theory",
                    "Schedule 45-minute deep work blocks",
                    "Use the The slover Quiz tool every Friday"
                  ].map((rec, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                      <ArrowRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                <h4 className="text-lg font-bold mb-2">Progress Tracker</h4>
                <div className="flex items-end gap-2 mb-4">
                  <span className="text-3xl font-black text-gray-900">0%</span>
                  <span className="text-sm font-medium text-gray-400 pb-1">Starting today</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 w-0 transition-all duration-1000" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
