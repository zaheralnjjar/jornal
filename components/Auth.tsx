import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Mail, Lock, Loader2, LogIn, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState<{type: 'error' | 'success', text: string} | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setMessage({ type: 'success', text: 'تم إنشاء الحساب! يرجى التحقق من بريدك الإلكتروني لتأكيد التسجيل.' });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      // Translate common errors if needed
      let errorMsg = error.message;
      if (errorMsg === 'Invalid login credentials') errorMsg = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 font-cairo dir-rtl">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden">
        <div className="bg-gray-900 p-8 text-center">
            <h2 className="text-3xl font-bold text-white font-amiri mb-2">يومياتي</h2>
            <p className="text-gray-400 font-tajawal">سجل دخولك لحفظ ذكرياتك بأمان</p>
        </div>

        <div className="p-8">
            <form onSubmit={handleAuth} className="space-y-6">
                
                {/* Email */}
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
                    <div className="relative">
                        <Mail className="absolute right-3 top-3 text-gray-400" size={20} />
                        <input 
                            type="email" 
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
                            placeholder="name@example.com"
                        />
                    </div>
                </div>

                {/* Password */}
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">كلمة المرور</label>
                    <div className="relative">
                        <Lock className="absolute right-3 top-3 text-gray-400" size={20} />
                        <input 
                            type="password" 
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
                            placeholder="••••••••"
                            minLength={6}
                        />
                    </div>
                </div>

                {/* Messages */}
                {message && (
                    <div className={`p-4 rounded-xl flex items-start gap-3 text-sm font-bold ${message.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                        {message.type === 'error' ? <AlertCircle size={20} className="shrink-0" /> : <CheckCircle2 size={20} className="shrink-0" />}
                        {message.text}
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold hover:bg-gray-800 transition-all shadow-lg active:scale-[0.98] disabled:opacity-70 flex justify-center items-center gap-2"
                >
                    {loading ? (
                        <Loader2 className="animate-spin" size={20} />
                    ) : (
                        isSignUp ? <><UserPlus size={20} /> إنشاء حساب</> : <><LogIn size={20} /> تسجيل الدخول</>
                    )}
                </button>
            </form>

            <div className="mt-6 text-center border-t border-gray-100 pt-6">
                <p className="text-gray-600 text-sm mb-2 font-tajawal">
                    {isSignUp ? 'لديك حساب بالفعل؟' : 'ليس لديك حساب؟'}
                </p>
                <button 
                    onClick={() => { setIsSignUp(!isSignUp); setMessage(null); }}
                    className="text-blue-600 font-bold hover:underline font-tajawal"
                >
                    {isSignUp ? 'سجل دخولك الآن' : 'أنشئ حساباً جديداً'}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
}