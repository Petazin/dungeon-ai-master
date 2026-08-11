import { useState } from 'react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface CharacterCreatorProps {
  campaignId: string;
  statsMethod: string;
  onCharacterCreated: (characterId: string) => void;
  onCancel: () => void;
}

const RACES = ['Humano', 'Elfo', 'Enano', 'Mediano', 'Dracónido', 'Tiflin'];
const CLASSES = ['Guerrero', 'Mago', 'Pícaro', 'Clérigo', 'Explorador', 'Paladín'];

export function CharacterCreator({ campaignId, statsMethod, onCharacterCreated, onCancel }: CharacterCreatorProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [race, setRace] = useState(RACES[0]);
  const [charClass, setCharClass] = useState(CLASSES[0]);
  
  // Standard array
  const [stats, setStats] = useState({
    Fuerza: 10,
    Destreza: 10,
    Constitución: 10,
    Inteligencia: 10,
    Sabiduría: 10,
    Carisma: 10
  });

  const totalStats = Object.values(stats).reduce((a, b) => a + b, 0);
  const MAX_TOTAL = 75; // 72 (Array estándar) + 3 (Bonus racial típico)
  const MAX_STAT = 20;
  
  const isStatsValid = totalStats <= MAX_TOTAL && Object.values(stats).every(v => v >= 3 && v <= MAX_STAT);

  const generateDiceStats = () => {
    const roll = () => {
      const rolls = [
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1
      ].sort((a, b) => b - a);
      return rolls[0] + rolls[1] + rolls[2];
    };
    
    setStats({
      Fuerza: roll(),
      Destreza: roll(),
      Constitución: roll(),
      Inteligencia: roll(),
      Sabiduría: roll(),
      Carisma: roll()
    });
  };

  const handleCreate = async () => {
    if (!user || !name) return;
    try {
      const docRef = await addDoc(collection(db, 'characters'), {
        userId: user.uid,
        name: name,
        race: race,
        class: charClass,
        level: 1,
        stats: stats,
        inventory: 'Equipamiento inicial básico.',
        activeCampaigns: [campaignId],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      onCharacterCreated(docRef.id);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'characters');
    }
  };

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-[500px] bg-[#0f0d0c] text-stone-200 border-stone-800">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl tracking-wide text-white">Crear Personaje</DialogTitle>
          <DialogDescription className="text-stone-400 font-serif italic">
            Forja tu destino en este mundo.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="grid gap-2">
                <Label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Nombre</Label>
                <Input value={name} onChange={e => setName(e.target.value)} className="bg-stone-950 border-stone-800 focus-visible:ring-amber-700" placeholder="Ej. Elrond" />
              </div>
              <div className="grid gap-2">
                <Label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Raza</Label>
                <select value={race} onChange={e => setRace(e.target.value)} className="h-10 px-3 bg-stone-950 border border-stone-800 rounded-md focus-visible:ring-amber-700 focus-visible:outline-none text-sm">
                  {RACES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="grid gap-2">
                <Label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Clase</Label>
                <select value={charClass} onChange={e => setCharClass(e.target.value)} className="h-10 px-3 bg-stone-950 border border-stone-800 rounded-md focus-visible:ring-amber-700 focus-visible:outline-none text-sm">
                  {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <Label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Atributos ({statsMethod})</Label>
                {statsMethod === 'dice' && (
                  <Button type="button" onClick={generateDiceStats} variant="outline" size="sm" className="h-7 text-[10px] bg-stone-900 border-amber-900 text-amber-500 hover:bg-amber-900/30">Tirar Dados</Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(stats).map(([stat, val]) => (
                  <div key={stat} className="flex items-center justify-between bg-stone-900/50 p-2 rounded border border-stone-800">
                    <span className="text-xs text-stone-400 font-bold">{stat}</span>
                    <Input 
                      type="number" 
                      min="3"
                      max={MAX_STAT}
                      value={val} 
                      onChange={e => {
                        let newVal = parseInt(e.target.value) || 0;
                        if (newVal > MAX_STAT) newVal = MAX_STAT;
                        setStats({...stats, [stat]: newVal});
                      }}
                      className="w-16 h-8 bg-stone-950 border-stone-700 text-center"
                      disabled={statsMethod === 'dice'}
                    />
                  </div>
                ))}
              </div>
              
              {statsMethod === 'standard' && (
                <div className="flex flex-col gap-1">
                  <p className="text-[10px] text-stone-500 italic">Asigna los valores: 15, 14, 13, 12, 10, 8 (puedes sumar tus modificadores de raza).</p>
                  <p className={`text-[10px] font-bold ${totalStats > MAX_TOTAL ? 'text-red-500' : 'text-stone-400'}`}>
                    Suma total: {totalStats} / {MAX_TOTAL} {totalStats > MAX_TOTAL && "(Te has pasado del límite)"}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex justify-between sm:justify-between">
          {step > 1 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)} className="text-stone-400 text-xs">Atrás</Button>
          ) : <div/>}
          
          {step < 2 ? (
            <Button onClick={() => { if(name) setStep(step + 1) }} className="bg-stone-800 hover:bg-stone-700 text-xs" disabled={!name}>Siguiente</Button>
          ) : (
            <Button 
              onClick={handleCreate} 
              disabled={!isStatsValid && statsMethod !== 'dice'}
              className="bg-gradient-to-r from-amber-700 to-amber-900 text-white font-bold text-xs uppercase tracking-widest disabled:opacity-50"
            >
              Finalizar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
