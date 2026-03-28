import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  MessageSquare, 
  Brain, 
  ClipboardCheck, 
  LayoutDashboard,
  GraduationCap,
  Settings,
  LogOut,
  Sparkles,
  Clock,
  Zap,
  Image as ImageIcon,
  Search,
  Library,
  TrendingUp,
  Target,
  Activity
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { TutorChat } from './components/TutorChat';
import { Toaster, toast } from 'sonner';
import { Flashcards } from './components/Flashcards';
import { Quiz } from './components/Quiz';
import { PersonalAI } from './components/PersonalAI';
import { SmartNotes } from './components/SmartNotes';
import { LiveSession } from './components/LiveSession';
import { AiVisualizer } from './components/AiVisualizer';
import { cn } from './lib/utils';
import { auth, db, googleProvider, signInWithPopup, onAuthStateChanged, User } from './firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  orderBy, 
  limit,
  doc,
  setDoc,
  getDoc
} from 'firebase/firestore';

type Tab = 'dashboard' | 'tutor' | 'flashcards' | 'quiz' | 'personal' | 'smart-notes' | 'live' | 'visualizer' | 'search' | 'library';

const studyData = [
  { name: 'Mon', hours: 4, score: 85 },
  { name: 'Tue', hours: 6, score: 88 },
  { name: 'Wed', hours: 3, score: 92 },
  { name: 'Thu', hours: 7, score: 90 },
  { name: 'Fri', hours: 5, score: 94 },
  { name: 'Sat', hours: 8, score: 96 },
  { name: 'Sun', hours: 4, score: 92 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [libraryItems, setLibraryItems] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        // Ensure user profile exists in Firestore
        const userDoc = doc(db, 'users', user.uid);
        const docSnap = await getDoc(userDoc);
        if (!docSnap.exists()) {
          await setDoc(userDoc, {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            role: 'user',
            createdAt: serverTimestamp()
          });
        }
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Sync Library
    const qLibrary = query(
      collection(db, 'library'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubLibrary = onSnapshot(qLibrary, (snapshot) => {
      setLibraryItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Sync Global Activity
    const qActivity = query(
      collection(db, 'activity'),
      orderBy('timestamp', 'desc'),
      limit(10)
    );
    const unsubActivity = onSnapshot(qActivity, (snapshot) => {
      setActivityLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubLibrary();
      unsubActivity();
    };
  }, [user]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success("Successfully signed in!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to sign in. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      toast.info("Signed out.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to sign out.");
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'library', label: 'Library', icon: Library },
    { id: 'search', label: 'Web Search', icon: Search },
    { id: 'visualizer', label: 'AI Visualizer', icon: ImageIcon },
    { id: 'live', label: 'Live Session', icon: Sparkles },
    { id: 'personal', label: 'Personal AI', icon: Brain },
    { id: 'tutor', label: 'AI Tutor', icon: MessageSquare },
    { id: 'smart-notes', label: 'Smart Notes', icon: BookOpen },
    { id: 'flashcards', label: 'Flashcards', icon: Brain },
    { id: 'quiz', label: 'Quizzes', icon: ClipboardCheck },
  ];

  return (
    <div className="flex h-screen bg-[#F8F9FA] font-sans text-gray-900">
      <Toaster position="top-right" richColors />
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-black tracking-tight text-gray-900">The slover</h1>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as Tab)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all",
                activeTab === item.id 
                  ? "bg-blue-50 text-blue-600" 
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              )}
            >
              <item.icon className={cn("w-5 h-5", activeTab === item.id ? "text-blue-600" : "text-gray-400")} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 mt-auto border-t border-gray-50">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-all">
            <Settings className="w-5 h-5 text-gray-400" />
            Settings
          </button>
          {user && (
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 transition-all"
            >
              <LogOut className="w-5 h-5 text-red-400" />
              Logout
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-gray-800 capitalize">{activeTab}</h2>
            {activeTab === 'dashboard' && (
              <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-black">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
                LIVE: {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">{user.displayName}</p>
                  <p className="text-xs text-gray-500">Premium Student</p>
                </div>
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 border-2 border-white shadow-sm" />
                )}
              </>
            ) : (
              <button 
                onClick={handleLogin}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-all"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && (
            <div className="max-w-6xl mx-auto space-y-8">
              {/* Hero Banner */}
              <div className="bg-white p-10 rounded-[32px] shadow-sm border border-gray-100 flex items-center justify-between overflow-hidden relative">
                <div className="relative z-10 max-w-lg">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest">Premium Access</span>
                    <span className="text-gray-400 text-xs font-medium">Updated 2m ago</span>
                  </div>
                  <h3 className="text-4xl font-black mb-4 leading-tight tracking-tight">Master any subject with <span className="text-blue-600">The slover</span> AI.</h3>
                  <p className="text-gray-500 mb-8 text-lg font-medium">Your personalized learning journey starts here. Chat with tutors, generate study aids, and track your progress.</p>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setActiveTab('tutor')}
                      className="px-8 py-4 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition-all shadow-lg flex items-center gap-2"
                    >
                      <MessageSquare className="w-5 h-5" />
                      Start Session
                    </button>
                    <button className="px-8 py-4 bg-gray-50 text-gray-600 rounded-2xl font-bold hover:bg-gray-100 transition-all">
                      View Goals
                    </button>
                  </div>
                </div>
                <div className="hidden lg:block relative">
                  <div className="w-64 h-64 bg-blue-50 rounded-full flex items-center justify-center">
                    <GraduationCap className="w-32 h-32 text-blue-600 opacity-20" />
                  </div>
                  <div className="absolute -top-4 -right-4 w-24 h-24 bg-white rounded-3xl shadow-xl flex items-center justify-center border border-gray-50 animate-bounce">
                    <Sparkles className="w-10 h-10 text-orange-400" />
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-6">
                {[
                  { label: 'Study Streak', value: '12', unit: 'Days', icon: Zap, color: 'text-orange-500' },
                  { label: 'Avg. Score', value: '92', unit: '%', icon: TrendingUp, color: 'text-green-500' },
                  { label: 'Focus Time', value: '42', unit: 'Hrs', icon: Clock, color: 'text-blue-500' },
                  { label: 'Active Goals', value: '08', unit: 'Tasks', icon: Target, color: 'text-purple-500' },
                ].map((stat, i) => (
                  <div key={i} className="card-utility p-6 flex flex-col justify-between h-40 group hover:border-gray-300 transition-all">
                    <div className="flex justify-between items-start">
                      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center bg-gray-50 group-hover:bg-white transition-colors", stat.color)}>
                        <stat.icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{stat.label}</span>
                    </div>
                    <div>
                      <span className="big-stat">{stat.value}</span>
                      <span className="text-muted ml-1">{stat.unit}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-3 gap-8">
                <div className="col-span-2 card-utility p-8">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-xl font-black tracking-tight">Learning Progress</h3>
                      <p className="text-muted">Your performance over the last 7 days</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full" />
                        <span className="text-xs font-bold text-gray-500">Hours</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full" />
                        <span className="text-xs font-bold text-gray-500">Score</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={studyData}>
                        <defs>
                          <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                        <XAxis 
                          dataKey="name" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fontWeight: 600, fill: '#9CA3AF' }}
                          dy={10}
                        />
                        <YAxis hide />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="hours" 
                          stroke="#3B82F6" 
                          strokeWidth={3}
                          fillOpacity={1} 
                          fill="url(#colorHours)" 
                        />
                        <Area 
                          type="monotone" 
                          dataKey="score" 
                          stroke="#10B981" 
                          strokeWidth={3}
                          fill="transparent"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-utility p-8 flex flex-col">
                  <h3 className="text-xl font-black tracking-tight mb-6 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-orange-500" />
                    Live Activity
                  </h3>
                  <div className="flex-1 space-y-6">
                    {activityLogs.length > 0 ? (
                      activityLogs.map((item, i) => (
                        <div key={i} className="flex items-center gap-4 group">
                          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110", item.color || "bg-blue-100 text-blue-600")}>
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-gray-900 truncate">{item.userName}</p>
                            <p className="text-xs text-gray-500 truncate">{item.action}</p>
                          </div>
                          <span className="text-[10px] font-black text-gray-300 uppercase shrink-0">
                            {item.timestamp?.toDate ? new Date(item.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-sm text-gray-400">No recent activity</p>
                      </div>
                    )}
                  </div>
                  <button className="mt-6 w-full py-3 bg-gray-50 text-gray-500 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-gray-100 transition-all">
                    View All Activity
                  </button>
                </div>
              </div>

              {/* Subject Explorer */}
              <div className="card-utility p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-black tracking-tight">Subject Explorer</h3>
                  <button className="text-blue-600 text-sm font-bold hover:underline">Browse All</button>
                </div>
                <div className="grid grid-cols-4 gap-6">
                  {[
                    { name: 'Quantum Physics', icon: Brain, color: 'bg-purple-50 text-purple-600', tab: 'tutor' },
                    { name: 'World History', icon: BookOpen, color: 'bg-blue-50 text-blue-600', tab: 'smart-notes' },
                    { name: 'Organic Chemistry', icon: ClipboardCheck, color: 'bg-green-50 text-green-600', tab: 'quiz' },
                    { name: 'Linear Algebra', icon: Brain, color: 'bg-orange-50 text-orange-600', tab: 'tutor' },
                  ].map((subject, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveTab(subject.tab as Tab)}
                      className="flex flex-col items-start p-6 rounded-[24px] border border-gray-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all text-left group"
                    >
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:rotate-12", subject.color)}>
                        <subject.icon className="w-6 h-6" />
                      </div>
                      <p className="font-black text-gray-900 leading-tight">{subject.name}</p>
                      <p className="text-xs text-gray-400 mt-2 font-medium uppercase tracking-widest">Explore {subject.tab}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tutor' && (
            <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)]">
              <TutorChat />
            </div>
          )}

          {activeTab === 'search' && (
            <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)]">
              <div className="mb-6">
                <h3 className="text-2xl font-black text-gray-900 flex items-center gap-2">
                  <Search className="w-6 h-6 text-blue-600" />
                  Google-Powered Search
                </h3>
                <p className="text-gray-500">Ask the AI to research anything using live Google Search data.</p>
              </div>
              <TutorChat mode="search" />
            </div>
          )}

          {activeTab === 'flashcards' && (
            <div className="max-w-4xl mx-auto h-full">
              <Flashcards />
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="max-w-4xl mx-auto h-full">
              <Quiz />
            </div>
          )}

          {activeTab === 'personal' && (
            <div className="h-full">
              <PersonalAI />
            </div>
          )}

          {activeTab === 'live' && (
            <div className="h-full">
              <LiveSession />
            </div>
          )}

          {activeTab === 'smart-notes' && (
            <div className="h-full">
              <SmartNotes />
            </div>
          )}

          {activeTab === 'visualizer' && (
            <div className="h-full">
              <AiVisualizer />
            </div>
          )}

          {activeTab === 'library' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-3xl font-black tracking-tight">My Library</h3>
                  <p className="text-gray-500 font-medium">Manage your saved notes, flashcards, and quizzes.</p>
                </div>
                <button className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg">
                  New Resource
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6">
                {libraryItems.length > 0 ? (
                  libraryItems.map((item, i) => (
                    <div key={i} className="card-utility p-6 group hover:border-blue-200 transition-all cursor-pointer">
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                          {item.type === 'Notes' && <BookOpen className="w-5 h-5" />}
                          {item.type === 'Flashcards' && <Brain className="w-5 h-5" />}
                          {item.type === 'Quiz' && <ClipboardCheck className="w-5 h-5" />}
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{item.type}</span>
                      </div>
                      <h4 className="font-black text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">{item.title}</h4>
                      <div className="flex items-center gap-3 mt-4 text-xs text-gray-400 font-medium">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> 
                          {item.createdAt?.toDate ? new Date(item.createdAt.toDate()).toLocaleDateString() : '...'}
                        </span>
                        <span className="w-1 h-1 bg-gray-200 rounded-full" />
                        <span>{item.items || 'No details'}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 text-center py-20 bg-gray-50 rounded-[32px] border-2 border-dashed border-gray-200">
                    <Library className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-bold">Your library is empty</p>
                    <p className="text-gray-400 text-sm">Start generating notes, flashcards, or quizzes to see them here.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
