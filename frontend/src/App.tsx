import AddWebsite from './components/AddWebsite'
import Entry from './components/Entry'
import OpenAiKey from './components/OpenAiKey'
import { selectEntries } from './store/chatSlice'
import { useAppSelector } from './store/hooks'
import UserForm from './userForm'
import './App.css'

function App() {
  const entries = useAppSelector(selectEntries)
  const isEmpty = entries.length === 0

  return (
    <main className={isEmpty ? 'app app-empty' : 'app'}>
      <header className="intro">
        <h1>Ask your websites</h1>
        {isEmpty && (
          <p>Get answers from the pages you’ve added, with the passages they came from.</p>
        )}
        <div className="actions">
          <OpenAiKey />
          <AddWebsite />
        </div>
      </header>
      {!isEmpty && (
        <div className="thread">
          {entries.map((entry) => (
            <Entry key={entry.id} entry={entry} />
          ))}
        </div>
      )}
      <UserForm />
    </main>
  )
}

export default App
