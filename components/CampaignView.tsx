import { useState, useEffect, useRef } from 'react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, doc, query, orderBy, onSnapshot, getDoc, addDoc, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { useAuth } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { askDM, generateSpokenAudio } from '@/lib/gemini';
import { playPCM } from '@/lib/audio';
import { Shield, Send, Mic, Volume2 } from 'lucide-react';
import { CharacterCreator } from './CharacterCreator';

interface CampaignViewProps {
  campaignId: string;
  onBack: () => void;
}

export function CampaignView({ campaignId, onBack }: CampaignViewProps) {
  const { user } = useAuth();
  const [campaign, setCampaign] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [character, setCharacter] = useState<any>(null);
  const [inputText, setInputText] = useState('');
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [editLoreMode, setEditLoreMode] = useState(false);
  const [editedLore, setEditedLore] = useState('');
  const [showCharCreator, setShowCharCreator] = useState(false);
  
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  // Load Campaign & Character
  useEffect(() => {
    if (!user) return;
    const unsubCamp = onSnapshot(doc(db, 'campaigns', campaignId), (docSnap) => {
      if (docSnap.exists()) {
        setCampaign({ id: docSnap.id, ...docSnap.data() });
        setEditedLore(docSnap.data().knowledgeBase || '');
      }
    }, e => handleFirestoreError(e, OperationType.GET, 'campaigns'));

    const q = query(collection(db, `campaigns/${campaignId}/messages`), orderBy('createdAt', 'asc'));
    const unsubMsgs = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setTimeout(() => endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, e => handleFirestoreError(e, OperationType.LIST, `campaigns/${campaignId}/messages`));

    // Look for our character globally
    const charQ = query(collection(db, 'characters'), where('activeCampaigns', 'array-contains', campaignId));
    const unsubChar = onSnapshot(charQ, (snapshot) => {
      const myChar = snapshot.docs.find(d => d.data().userId === user.uid);
      if (myChar) {
        setCharacter({ id: myChar.id, ...myChar.data() });
      }
    }, e => handleFirestoreError(e, OperationType.LIST, `characters`));

    return () => {
      unsubCamp();
      unsubMsgs();
      unsubChar();
    };
  }, [campaignId, user]);

  const handleSendMessage = async () => {
    if (!user || !inputText.trim() || !campaign) return;
    
    const textToSend = inputText.trim();
    setInputText('');
    
    const senderName = character ? character.name : user.displayName || 'Player';
    
    // Add user message to DB
    try {
      await addDoc(collection(db, `campaigns/${campaignId}/messages`), {
        senderId: user.uid,
        senderName: senderName,
        type: 'player',
        text: textToSend,
        createdAt: serverTimestamp()
      });
      
      // AI triggers since player is acting
      // We only let the person who sent the message trigger the DM AI to prevent duplication!
      const dmReply = await askDM(campaign.knowledgeBase || '', messages, textToSend, senderName);
      
      await addDoc(collection(db, `campaigns/${campaignId}/messages`), {
        senderId: campaign.ownerId, // DM is owner
        senderName: 'Dungeon Master',
        type: 'dm',
        text: dmReply,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, `campaigns/${campaignId}/messages`);
    }
  };

  const synthesizeAndPlay = async (text: string) => {
    if (isPlayingAudio || isSynthesizing) return;
    setIsSynthesizing(true);
    // Find a speaker name pattern like 'NPC Name:' or use 'Kore' for DM, 'Puck' for NPCs.
    let voice = 'Kore';
    if (text.includes('Goblin') || text.includes('Orc')) voice = 'Puck'; // Just a small heuristic
    
    const pcm = await generateSpokenAudio(text, voice);
    setIsSynthesizing(false);
    if (pcm) {
      setIsPlayingAudio(true);
      await playPCM(pcm);
      setIsPlayingAudio(false);
    }
  };
  
  const handleDictate = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = 'es-ES'; // Set to Spanish primarily based on user prompt, but could be dynamic
      rec.start();
      rec.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setInputText(prev => prev + ' ' + transcript);
      }
    } else {
      alert("Su navegador no soporta el reconocimiento de voz.");
    }
  };

  const handleCreateCharacter = () => {
    setShowCharCreator(true);
  };

  const handleSaveLore = async () => {
    try {
      await updateDoc(doc(db, 'campaigns', campaignId), {
        knowledgeBase: editedLore,
        updatedAt: serverTimestamp()
      });
      setEditLoreMode(false);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'campaigns');
    }
  };

  if (!campaign) return <div className="text-stone-500 uppercase tracking-[0.2em] flex flex-col items-center justify-center py-32 font-bold text-xs">Loading Campaign...</div>;

  return (
    <div className="flex h-[calc(100vh-160px)] gap-8 mt-2">
      {showCharCreator && (
        <CharacterCreator 
          campaignId={campaignId} 
          statsMethod={campaign.statsMethod || 'standard'} 
          onCharacterCreated={() => setShowCharCreator(false)} 
          onCancel={() => setShowCharCreator(false)} 
        />
      )}
      {/* Sidebar */}
      <div className="w-72 border-r border-stone-800 bg-[#0f0d0c] rounded-xl flex flex-col p-6 shrink-0 shadow-xl overflow-y-auto">
        <button type="button" onClick={onBack} className="text-left px-0 text-stone-500 hover:text-stone-300 hover:bg-transparent font-bold uppercase tracking-widest text-[10px] mb-6 transition-colors">
          ← Menú Principal
        </button>
        <div>
          <h3 className="font-serif text-2xl mb-2 text-white">{campaign.name}</h3>
          <p className="text-sm text-stone-400 italic font-serif leading-relaxed line-clamp-4">{campaign.description}</p>
        </div>
        
        <div className="mt-8">
          <h4 className="text-xs font-bold text-stone-500 uppercase tracking-[0.2em] mb-4">Tu Personaje</h4>
          {!character ? (
            <Button onClick={handleCreateCharacter} className="w-full bg-stone-900/50 border border-stone-800 hover:bg-stone-800 text-xs font-bold uppercase tracking-widest text-stone-400 h-12">
              + Crear Personaje
            </Button>
          ) : (
            <div className="p-4 bg-stone-900/50 border border-stone-800 rounded-xl flex flex-col gap-2 shadow-inner">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-900/20 rounded-lg border border-amber-600/30 flex items-center justify-center text-amber-600 font-serif font-bold text-xl">
                  {character.name.charAt(0)}
                </div>
                <div>
                  <div className="text-sm font-bold text-stone-200">{character.name}</div>
                  <div className="text-[10px] text-amber-500 uppercase tracking-widest font-bold mt-0.5">{character.race} {character.class} • Lvl {character.level}</div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="mt-auto pt-6 border-t border-stone-800 mt-8">
          <Dialog open={editLoreMode} onOpenChange={setEditLoreMode}>
            <DialogTrigger asChild>
              <Button className="w-full bg-stone-900 border border-stone-800 hover:bg-stone-800 text-xs font-bold uppercase tracking-widest text-stone-400 h-10 mb-4 transition-colors">
                {campaign.ownerId === user?.uid ? '⚙️ Lore & Reglas' : '📖 Ver Lore'}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] bg-[#0f0d0c] text-stone-200 border-stone-800 max-h-[85vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="font-serif text-xl tracking-wide text-white">Campaign Lore & Rules</DialogTitle>
                <DialogDescription className="text-stone-400 font-serif italic">
                  Aquí defines las reglas del juego, stats de monstruos, NPCs clave y el mundo que el Maestro del Calabozo AI usará como contexto absoluto.
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 min-h-0 py-4 grid gap-4">
                <Textarea 
                  id="loreText" 
                  value={editedLore} 
                  onChange={e => setEditedLore(e.target.value)}
                  disabled={campaign.ownerId !== user?.uid}
                  className="bg-stone-950 border-stone-800 focus-visible:ring-amber-700 h-[50vh] resize-none font-mono text-sm leading-relaxed"
                  placeholder="Pega aquí tu pdf, las misiones principales, y secretos de la trama..."
                />
              </div>
              <DialogFooter>
                {campaign.ownerId === user?.uid && (
                  <Button type="button" onClick={handleSaveLore} className="bg-gradient-to-r from-amber-700 to-amber-900 border border-amber-600 uppercase tracking-widest font-bold text-xs shadow-[0_0_10px_rgba(180,83,9,0.3)] hover:shadow-[0_0_20px_rgba(180,83,9,0.5)] transition-all">Guardar Cambios</Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="p-4 bg-amber-900/10 border border-amber-900/30 rounded-lg text-center">
            <p className="text-[10px] text-amber-600 font-bold uppercase mb-1 tracking-widest">Estado de Partida</p>
            <p className="text-[11px] text-stone-400 italic font-serif">"The shadows lengthen..."</p>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-stone-900/80 to-[#0c0a09] rounded-xl border border-stone-800 overflow-hidden shadow-2xl relative">
        <div className="flex-1 overflow-y-auto p-8 space-y-8 scroll-smooth">
          {messages.map((msg, i) => {
            const isDM = msg.type === 'dm' || msg.type === 'system';
            
            if (isDM) {
              return (
                <div key={msg.id || i} className="w-full max-w-3xl mx-auto flex flex-col items-center my-6">
                  <div className="flex items-center justify-center gap-2 mb-4 text-amber-600/50 w-full">
                    <div className="h-px flex-1 bg-current opacity-30"></div>
                    <div className="text-[10px] uppercase tracking-widest font-bold flex items-center gap-3">
                      {msg.senderName} 
                      <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full hover:bg-amber-900/20" onClick={() => synthesizeAndPlay(msg.text)} title="Leer en voz alta">
                        <Volume2 className="h-3 w-3 text-amber-600" />
                      </Button>
                    </div>
                    <div className="h-px flex-1 bg-current opacity-30"></div>
                  </div>
                  <p className="text-lg font-serif text-stone-200 leading-relaxed italic text-center px-4">
                    "{msg.text}"
                  </p>
                </div>
              );
            }

            return (
              <div key={msg.id || i} className="flex flex-col items-end ml-auto max-w-[70%]">
                <span className="text-[10px] text-stone-500 uppercase font-bold tracking-[0.15em] mb-2 px-1">
                  {msg.senderName}
                </span>
                <div className="p-4 bg-stone-900/60 text-stone-300 rounded-xl rounded-tr-sm border border-stone-800 shadow-md text-sm font-sans leading-relaxed">
                  {msg.text}
                </div>
              </div>
            );
          })}
          <div ref={endOfMessagesRef} />
        </div>

        <div className="h-24 bg-[#080706] border-t border-stone-800 flex items-center px-8 gap-4 opacity-95">
           <Button variant="outline" size="icon" onClick={handleDictate} className="shrink-0 w-12 h-12 rounded-full border-stone-700 bg-stone-900 text-stone-400 hover:text-amber-500 hover:border-amber-600 hover:bg-amber-900/20 transition-colors">
             <Mic className="h-5 w-5" />
           </Button>
           <Input 
             value={inputText}
             onChange={e => setInputText(e.target.value)}
             onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
             placeholder={character ? `What does ${character.name} do?` : "State your action..."}
             className="h-12 bg-stone-900/50 border-stone-700 focus-visible:ring-amber-700 text-stone-200 placeholder:text-stone-600 placeholder:font-serif placeholder:italic"
             disabled={!character}
           />
           <Button onClick={handleSendMessage} className="group relative w-12 h-12 bg-gradient-to-r from-amber-700 to-amber-900 rounded-full shadow-[0_0_20px_rgba(180,83,9,0.3)] border border-amber-600 shrink-0 hover:shadow-[0_0_30px_rgba(180,83,9,0.4)] transition-all p-0 flex items-center justify-center" disabled={!character || !inputText.trim() || isSynthesizing}>
             <Send className="h-5 w-5 text-white ml-0.5" />
           </Button>
        </div>
      </div>
    </div>
  );
}
