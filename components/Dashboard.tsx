import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, collectionGroup, doc, query, where, onSnapshot, addDoc, serverTimestamp, getDocs, updateDoc, arrayUnion, deleteDoc } from 'firebase/firestore';
import { useAuth } from '@/lib/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CampaignView } from './CampaignView';
import geminiFiles from '@/lib/gemini-files.json';
import { Trash2, Clock, Users, Sparkles, Loader2 } from 'lucide-react';
import { improveCampaignText } from '@/lib/gemini';

export function Dashboard() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [allCharacters, setAllCharacters] = useState<any[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  
  // New campaign state
  const [newCampName, setNewCampName] = useState('');
  const [newCampDesc, setNewCampDesc] = useState('');
  const [newCampLore, setNewCampLore] = useState('');
  const [statsMethod, setStatsMethod] = useState('standard');
  const [selectedModuleUri, setSelectedModuleUri] = useState('');
  const [joinCampId, setJoinCampId] = useState('');
  
  const [isImprovingDesc, setIsImprovingDesc] = useState(false);
  const [isImprovingLore, setIsImprovingLore] = useState(false);

  useEffect(() => {
    if (!user) return;
    
    // We list campaigns where user is a member
    const q = query(collection(db, 'campaigns'), where('members', 'array-contains', user.uid));
    const unsubscribeCamps = onSnapshot(q, (snapshot) => {
      const camps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCampaigns(camps);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'campaigns');
    });

    // Also fetch all characters to match them with campaigns
    // Also fetch all characters to match them with campaigns using collectionGroup
    const charQ = query(collectionGroup(db, 'characters'));
    const unsubscribeChars = onSnapshot(charQ, (snapshot) => {
      const chars = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllCharacters(chars);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'characters');
    });

    return () => {
      unsubscribeCamps();
      unsubscribeChars();
    };
  }, [user]);

  const handleDeleteCampaign = async (campId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Evitar entrar a la campaña
    if (confirm('¿Estás seguro de que quieres eliminar esta campaña permanentemente? Esta acción no se puede deshacer.')) {
      try {
        await deleteDoc(doc(db, 'campaigns', campId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'campaigns');
      }
    }
  };

  const handleCreateCampaign = async () => {
    if (!user || !newCampName) return;
    
    // Validación de campaña custom
    if (!selectedModuleUri && (!newCampDesc.trim() || !newCampLore.trim())) {
      alert("Para campañas personalizadas (sin módulo oficial), la Descripción y el Lore Adicional son obligatorios para guiar a la IA.");
      return;
    }

    try {
      const docRef = await addDoc(collection(db, 'campaigns'), {
        name: newCampName,
        description: newCampDesc,
        ownerId: user.uid,
        members: [user.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        knowledgeBase: newCampLore,
        statsMethod: statsMethod,
        moduleUri: selectedModuleUri
      });
      setSelectedCampaignId(docRef.id);
      setNewCampName('');
      setNewCampDesc('');
      setNewCampLore('');
      setSelectedModuleUri('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'campaigns');
    }
  };

  const handleImproveDesc = async () => {
    if (!newCampDesc.trim()) return;
    setIsImprovingDesc(true);
    const improved = await improveCampaignText(newCampDesc, 'description');
    setNewCampDesc(improved);
    setIsImprovingDesc(false);
  };

  const handleImproveLore = async () => {
    if (!newCampLore.trim()) return;
    setIsImprovingLore(true);
    const improved = await improveCampaignText(newCampLore, 'lore');
    setNewCampLore(improved);
    setIsImprovingLore(false);
  };

  const handleJoinCampaign = async () => {
    if (!user || !joinCampId) return;
    try {
      const docRef = doc(db, 'campaigns', joinCampId);
      await updateDoc(docRef, {
        members: arrayUnion(user.uid),
        updatedAt: serverTimestamp()
      });
      setSelectedCampaignId(joinCampId);
      setJoinCampId('');
    } catch (e) {
      console.error(e);
      alert("Error al unirse. Verifica si el ID es correcto.");
    }
  };

  if (selectedCampaignId) {
    return (
      <CampaignView 
        campaignId={selectedCampaignId} 
        onBack={() => setSelectedCampaignId(null)} 
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 mb-8 mt-6">
        <div>
          <h2 className="text-3xl font-serif text-white tracking-wide">Your Campaigns</h2>
          <p className="text-stone-400 font-serif italic text-sm mt-1">"The shadows lengthen in the crypt of souls..."</p>
        </div>
        
        <div className="flex gap-4">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" className="h-10 px-6 bg-stone-900 border border-stone-700 rounded text-xs font-bold uppercase tracking-widest text-stone-400 hover:text-white hover:border-stone-500 transition-colors" />}>
              Unirse
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-[#0f0d0c] text-stone-200 border-stone-800">
              <DialogHeader>
                <DialogTitle className="font-serif text-xl tracking-wide text-white">Unirse a una Campaña</DialogTitle>
                <DialogDescription className="text-stone-400 italic font-serif">
                  Pídele al Dungeon Master (dueño de la campaña) el ID de la campaña para unirte.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="joinId" className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">ID de Campaña</Label>
                  <Input 
                    id="joinId" 
                    value={joinCampId} 
                    onChange={(e) => setJoinCampId(e.target.value)} 
                    className="bg-stone-950 border-stone-800 focus-visible:ring-amber-700" 
                    placeholder="Ej. xyZ123ABC"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" onClick={handleJoinCampaign} className="w-full bg-gradient-to-r from-amber-700 to-amber-900 border border-amber-600 uppercase tracking-widest font-bold text-xs">Entrar a la partida</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger render={<Button className="h-10 px-6 bg-gradient-to-r from-amber-700 to-amber-900 rounded border border-amber-600 font-bold uppercase tracking-widest text-white shadow-[0_0_10px_rgba(180,83,9,0.3)] hover:shadow-[0_0_20px_rgba(180,83,9,0.5)] transition-all" />}>
              Nueva Campaña
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] bg-[#0f0d0c] text-stone-200 border-stone-800 max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-serif text-xl tracking-wide text-white">Forge a New World</DialogTitle>
                <DialogDescription className="text-stone-400 font-serif italic">
                  Create a new campaign where you act as the administrator. The AI will be the Dungeon Master.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name" className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Campaign Name</Label>
                  <Input 
                    id="name" 
                    value={newCampName} 
                    onChange={(e) => setNewCampName(e.target.value)} 
                    className="bg-stone-950 border-stone-800 focus-visible:ring-amber-700" 
                    placeholder="e.g. Curse of Strahd"
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="desc" className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Descripción {!selectedModuleUri && <span className="text-red-500">*</span>}</Label>
                      <span className="text-[10px] text-stone-500 italic">Contexto y trama inicial. Escribe una base y usa la IA para mejorarla.</span>
                    </div>
                    <Button type="button" onClick={handleImproveDesc} disabled={isImprovingDesc || !newCampDesc.trim()} variant="ghost" className="h-6 px-2 text-[10px] font-bold text-amber-500 hover:text-amber-400 hover:bg-amber-900/20 uppercase tracking-wider disabled:opacity-50">
                      {isImprovingDesc ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
                      Mejorar
                    </Button>
                  </div>
                  <Textarea 
                    id="desc" 
                    value={newCampDesc} 
                    onChange={(e) => setNewCampDesc(e.target.value)} 
                    className={`bg-stone-950 border-stone-800 focus-visible:ring-amber-700 ${!selectedModuleUri && !newCampDesc.trim() ? 'border-red-900/50' : ''}`}
                    placeholder="Escribe la idea principal aquí..."
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="statsMethod" className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Método de Stats de Personajes</Label>
                  <select 
                    id="statsMethod" 
                    value={statsMethod} 
                    onChange={(e) => setStatsMethod(e.target.value)} 
                    className="h-10 px-3 bg-stone-950 border border-stone-800 rounded-md focus-visible:ring-amber-700 focus-visible:outline-none text-sm"
                  >
                    <option value="standard">Array Estándar (Recomendado/Fácil)</option>
                    <option value="pointbuy">Compra de Puntos (Equilibrado/Medio)</option>
                    <option value="dice">Tirar Dados (Clásico/Azar)</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="module" className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Módulo de Campaña Oficial</Label>
                  <select 
                    id="module" 
                    value={selectedModuleUri} 
                    onChange={(e) => setSelectedModuleUri(e.target.value)} 
                    className="h-10 px-3 bg-stone-950 border border-stone-800 rounded-md focus-visible:ring-amber-700 focus-visible:outline-none text-sm text-stone-400"
                  >
                    <option value="">Sin módulo oficial (Usar solo lore personalizado)</option>
                    {geminiFiles && Object.entries(geminiFiles).map(([filename, fileData]: [string, any]) => {
                      if (filename.includes('Campaña')) {
                        return <option key={fileData.uri} value={fileData.uri}>{filename.replace('.pdf', '')}</option>
                      }
                      return null;
                    })}
                  </select>
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="lore" className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Lore Adicional / House Rules {!selectedModuleUri && <span className="text-red-500">*</span>}</Label>
                      <span className="text-[10px] text-stone-500 italic">Escribe tus reglas, monstruos o secretos y deja que la IA los ordene.</span>
                    </div>
                    <Button type="button" onClick={handleImproveLore} disabled={isImprovingLore || !newCampLore.trim()} variant="ghost" className="h-6 px-2 text-[10px] font-bold text-amber-500 hover:text-amber-400 hover:bg-amber-900/20 uppercase tracking-wider disabled:opacity-50">
                      {isImprovingLore ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
                      Mejorar
                    </Button>
                  </div>
                  <Textarea 
                    id="lore" 
                    value={newCampLore} 
                    onChange={(e) => setNewCampLore(e.target.value)} 
                    className={`bg-stone-950 border-stone-800 focus-visible:ring-amber-700 h-24 ${!selectedModuleUri && !newCampLore.trim() ? 'border-red-900/50' : ''}`}
                    placeholder="Notas sueltas de NPCs, reglas, etc..."
                  />
                </div>
              </div>
              <DialogFooter>
                <Button 
                  type="button" 
                  onClick={handleCreateCampaign} 
                  disabled={isImprovingDesc || isImprovingLore || (!selectedModuleUri && (!newCampDesc.trim() || !newCampLore.trim()) && newCampName.trim() !== '')}
                  className="w-full bg-gradient-to-r from-amber-700 to-amber-900 border border-amber-600 uppercase tracking-widest font-bold text-xs disabled:opacity-50"
                >
                  Initialize Campaign
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map(camp => {
          const campChars = allCharacters.filter(c => c.activeCampaigns?.includes(camp.id));
          const daysActive = camp.createdAt ? Math.floor((Date.now() - camp.createdAt.toDate().getTime()) / (1000 * 60 * 60 * 24)) : 0;
          
          return (
            <Card key={camp.id} className="bg-stone-950/50 border-stone-800 overflow-hidden group hover:border-amber-900/50 cursor-pointer transition-all shadow-lg hover:shadow-xl hover:shadow-amber-900/10 flex flex-col" onClick={() => setSelectedCampaignId(camp.id)}>
              <CardHeader className="pb-3">
                <CardTitle className="text-xl flex items-start justify-between font-serif text-stone-200 tracking-wide">
                  <div className="flex flex-col gap-1">
                    <span>{camp.name}</span>
                    {camp.ownerId === user?.uid && <span className="text-[9px] w-max bg-amber-900/30 border border-amber-600/50 px-2 py-0.5 rounded text-amber-500 uppercase font-sans tracking-widest">Dueño</span>}
                  </div>
                  {camp.ownerId === user?.uid && (
                    <button onClick={(e) => handleDeleteCampaign(camp.id, e)} className="text-stone-600 hover:text-red-500 transition-colors p-1" title="Eliminar campaña">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </CardTitle>
                <CardDescription className="text-stone-400 italic font-serif line-clamp-2 mt-2">{camp.description}</CardDescription>
              </CardHeader>
              
              <CardContent className="flex-1 pb-4">
                <div className="flex items-center gap-2 mb-4 text-[10px] uppercase tracking-widest text-stone-500 font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Día {daysActive}</span>
                </div>
                
                <div>
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-stone-500 font-bold mb-2">
                    <Users className="w-3.5 h-3.5" />
                    <span>Jugadores ({campChars.length})</span>
                  </div>
                  {campChars.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {campChars.map(char => (
                        <div key={char.id} className="flex items-center gap-1.5 bg-stone-900/50 border border-stone-800 rounded-full px-2 py-1" title={`${char.name} (${char.race} ${char.class})`}>
                          <div className="w-4 h-4 rounded-full bg-amber-900/30 border border-amber-600/30 flex items-center justify-center text-[8px] text-amber-500 font-bold">
                            {char.name.charAt(0)}
                          </div>
                          <span className="text-[10px] text-stone-300 truncate max-w-[80px]">{char.name}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-stone-600 italic">No hay personajes unidos aún.</p>
                  )}
                </div>
              </CardContent>

              <CardFooter className="bg-[#080706] p-4 border-t border-stone-800 mt-auto">
                <p className="text-[10px] text-stone-500 uppercase font-bold tracking-widest font-mono">ID: {camp.id}</p>
              </CardFooter>
            </Card>
          );
        })}
        {campaigns.length === 0 && (
          <div className="col-span-full py-16 text-center border-2 border-dashed border-stone-800 rounded-lg bg-stone-900/20">
            <p className="text-stone-500 font-serif italic">You are not part of any campaigns yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
