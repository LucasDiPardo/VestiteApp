import { useState } from 'react'
import { FittingRoom } from './components/FittingRoom'
import { OutfitsView } from './components/OutfitsView'
import { SuggestionsView } from './components/SuggestionsView'
import { WardrobeView } from './components/WardrobeView'
import { useWardrobe, WardrobeProvider } from './state/WardrobeContext'

type Tab = 'probador' | 'armario' | 'outfits' | 'sugerencias'

const TABS: { id: Tab; label: string }[] = [
  { id: 'probador', label: 'Probador' },
  { id: 'armario', label: 'Armario' },
  { id: 'outfits', label: 'Mis outfits' },
  { id: 'sugerencias', label: 'Sugerencias' },
]

function Shell() {
  const { loading, garments } = useWardrobe()
  const [tab, setTab] = useState<Tab>(() => 'probador')
  const goTry = () => setTab('probador')

  return (
    <div className="app">
      <header className="topbar">
        <h1>Vestite</h1>
        <nav>
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </nav>
      </header>
      <main>
        {loading ? (
          <p className="page muted">Cargando…</p>
        ) : tab === 'probador' && garments.length === 0 ? (
          <div className="page empty">
            <p>¡Bienvenido! Empezá cargando tu ropa.</p>
            <p className="muted">Todo se guarda solo en este dispositivo.</p>
            <button className="btn primary" onClick={() => setTab('armario')}>Ir al armario</button>
          </div>
        ) : tab === 'probador' ? (
          <FittingRoom />
        ) : tab === 'armario' ? (
          <WardrobeView />
        ) : tab === 'outfits' ? (
          <OutfitsView onTry={goTry} />
        ) : (
          <SuggestionsView onTry={goTry} />
        )}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <WardrobeProvider>
      <Shell />
    </WardrobeProvider>
  )
}
