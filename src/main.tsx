import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ensureStarter } from './lib/rewards'
import { initSync } from './lib/sync'
import BookDetail from './pages/BookDetail'
import Bookshelf from './pages/Bookshelf'
import Collection from './pages/Collection'
import Home from './pages/Home'
import Notes from './pages/Notes'
import Report from './pages/Report'
import Session from './pages/Session'
import Settings from './pages/Settings'
import './styles/global.css'

ensureStarter()
initSync()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="books" element={<Bookshelf />} />
          <Route path="books/:id" element={<BookDetail />} />
          <Route path="notes" element={<Notes />} />
          <Route path="collection" element={<Collection />} />
          <Route path="report" element={<Report />} />
          <Route path="session" element={<Session />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </HashRouter>
  </React.StrictMode>,
)
