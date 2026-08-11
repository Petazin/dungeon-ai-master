import { useEffect } from 'react';
import { useAuth } from '@/lib/store';
import { auth, loginWithGoogle, logout, handleFirestoreError, OperationType, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { Dashboard } from '@/components/Dashboard';

export default function App() {
  const { user, loading, setUser, setLoading } = useAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        // Ensure user doc exists
        try {
          const userRef = doc(db, 'users', u.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
             await setDoc(userRef, {
               email: u.email,
               displayName: u.displayName || 'Player',
               createdAt: serverTimestamp(),
               updatedAt: serverTimestamp()
             });
          }
        } catch (e) {
          console.error("Error creating user profile", e);
        }
      }
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [setUser, setLoading]);

  if (loading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-[#0c0a09] text-stone-500 font-serif tracking-[0.2em] uppercase text-xs">Loading...</div>;
  }

  return (
    <div className="dark min-h-screen bg-[#0c0a09] text-stone-300 font-sans selection:bg-[#1c1917] flex flex-col">
      <header className="h-16 border-b border-stone-800 bg-[#120f0e] flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-amber-900/30 border border-amber-600/50 flex items-center justify-center">
            <div className="w-4 h-4 text-amber-500 pb-0.5">◈</div>
          </div>
          <h1 className="text-xl font-serif text-amber-500 tracking-wider font-bold uppercase">Dungeon AI Master</h1>
        </div>
        {user ? (
          <div className="flex items-center gap-4">
            <div className="px-3 py-1 bg-stone-900 border border-stone-700 rounded text-xs text-stone-400 font-mono tracking-tighter uppercase">{user.displayName}</div>
            <Button variant="outline" size="sm" onClick={logout} className="h-8 px-4 bg-stone-900 border border-stone-700 rounded text-xs font-bold uppercase tracking-widest text-stone-500 hover:text-white hover:bg-stone-800">Disconnect</Button>
          </div>
        ) : null}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 py-8 flex flex-col">
        {!user ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-8 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-stone-900/50 to-transparent border border-stone-800/50 rounded-2xl">
            <div className="text-center space-y-4 max-w-lg">
              <h2 className="text-4xl font-serif text-stone-200">Enter the Realm</h2>
              <p className="text-stone-400 leading-relaxed italic font-serif">
                "The iron gates groan under the weight of centuries. A cold mist clings to your ankles..."
              </p>
              <p className="text-sm text-stone-500 uppercase tracking-widest mt-6 pt-6 border-t border-stone-800/50">
                A persistent world where Gemini acts as your Dungeon Master.
              </p>
            </div>
            <Button onClick={loginWithGoogle} size="lg" className="group mt-4 relative flex items-center justify-center h-12 px-8 bg-gradient-to-r from-amber-700 to-amber-900 rounded-full shadow-[0_0_20px_rgba(180,83,9,0.3)] border border-amber-600">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-white opacity-80 animate-pulse"></div>
                <span className="text-sm font-black uppercase tracking-[0.15em] text-white">Join with Google</span>
              </div>
            </Button>
          </div>
        ) : (
          <Dashboard />
        )}
      </main>
      <Toaster theme="dark" />
    </div>
  );
}
