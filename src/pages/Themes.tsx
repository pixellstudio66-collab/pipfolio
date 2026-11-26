import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Check, Sparkles, Palette } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ThemeToggle } from '@/components/ThemeToggle';
import { backgroundCatalog, effectCatalog, normalizeBackground } from '@/lib/themeCatalog';

export default function Themes() {
  const [selected, setSelected] = useState(() => normalizeBackground(localStorage.getItem('selected-shader')));
  const [particles, setParticles] = useState(localStorage.getItem('particles-enabled') === 'true');
  useEffect(() => {
    const sync = (e: Event) => setSelected(normalizeBackground((e as CustomEvent<string>).detail));
    window.addEventListener('shader-change', sync);
    return () => window.removeEventListener('shader-change', sync);
  }, []);
  const choose = (id: string) => {
    setSelected(id); localStorage.setItem('selected-shader', id);
    window.dispatchEvent(new CustomEvent('shader-change', { detail: id }));
  };
  return <div className="space-y-8 py-4">
    <PageHeader title="Appearance" icon={Palette} />
    <section className="flex items-center justify-between border-b border-border pb-6">
      <h2 className="text-xl font-bold">Light / Dark</h2><ThemeToggle />
    </section>
    <section className="space-y-4"><h2 className="text-xl font-bold">Effects</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{effectCatalog.map(effect => <Button key={effect.id} variant="outline" aria-pressed={selected === effect.id} className="h-16 justify-start gap-3 whitespace-normal" onClick={() => choose(effect.id)}>
        <Sparkles className="h-4 w-4 text-primary shrink-0" /><span className="flex-1 text-left">{effect.label}</span>{selected === effect.id && <Check className="h-4 w-4 text-primary shrink-0" />}
      </Button>)}</div>
    </section>
    <section className="space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Backgrounds</h2><div className="flex items-center gap-2"><Label htmlFor="particles">Particles</Label><Switch id="particles" checked={particles} onCheckedChange={value => { setParticles(value); localStorage.setItem('particles-enabled', String(value)); window.dispatchEvent(new CustomEvent('particles-change', { detail: value })); }} /></div></div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{backgroundCatalog.map(bg => <Button key={bg.id} variant="outline" aria-pressed={selected === bg.id} onClick={() => choose(bg.id)} className="h-auto p-0 flex-col overflow-hidden gap-0 text-left">
        <div className="aspect-video w-full relative bg-secondary">{bg.video ? <video src={bg.video} muted playsInline preload="metadata" className="w-full h-full object-cover" /> : <img src={bg.image} alt={bg.label} loading="lazy" className="w-full h-full object-cover" />}{selected === bg.id && <span className="absolute top-3 right-3 p-1 bg-primary text-primary-foreground rounded-full"><Check className="h-4 w-4" /></span>}</div><span className="w-full p-4 font-semibold">{bg.label}</span>
      </Button>)}</div>
    </section>
  </div>;
}
