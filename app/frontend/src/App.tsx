import { TalkSheet } from './components/TalkSheet'
import { TopBar } from './components/TopBar'
import { Building } from './screens/Building'
import { Chat } from './screens/Chat'
import { Landing } from './screens/Landing'
import { Symptoms } from './screens/Symptoms'
import { Upload } from './screens/Upload'
import { useSession } from './useSession'

export default function App() {
  const session = useSession()
  const { screen, sheetOpen } = session.state
  return (
    <div className="flex h-full items-center justify-center">
      {/* Phone frame: fills a real phone, 390×844 on a laptop. */}
      <div className="relative flex h-full max-h-[844px] w-full max-w-[390px] flex-col overflow-hidden bg-ground sm:rounded-[28px] sm:shadow-xl">
        <TopBar session={session} />
        {screen === 'landing' && <Landing session={session} />}
        {screen === 'upload' && <Upload session={session} />}
        {screen === 'symptoms' && <Symptoms session={session} />}
        {screen === 'building' && <Building session={session} />}
        {screen === 'chat' && <Chat session={session} />}
        {sheetOpen && <TalkSheet session={session} />}
      </div>
    </div>
  )
}
