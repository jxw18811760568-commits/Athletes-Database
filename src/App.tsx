import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import Login from '@/pages/Login'
import ResetPassword from '@/pages/ResetPassword'
import Dashboard from '@/pages/Dashboard'
import Layout from '@/components/Layout'

import AthleteList from '@/pages/AthleteList'
import AthleteForm from '@/pages/AthleteForm'
import AthleteDetail from '@/pages/AthleteDetail'

import DataEntry from '@/pages/DataEntry'
import DataImport from '@/pages/DataImport'
import DataAnalysis from '@/pages/DataAnalysis'
import Reports from '@/pages/Reports'
import Settings from '@/pages/Settings'

// Protected Route Component
const PrivateRoute = () => {
  const { session, loading } = useAuth()

  if (loading) return <div className="flex items-center justify-center h-screen">加载中...</div>
  
  return session ? (
    <Layout>
      <Outlet />
    </Layout>
  ) : (
    <Navigate to="/login" />
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route element={<PrivateRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/athletes" element={<AthleteList />} />
            <Route path="/athletes/new" element={<AthleteForm />} />
            <Route path="/athletes/:id" element={<AthleteDetail />} />
            <Route path="/athletes/:id/edit" element={<AthleteForm />} />
            <Route path="/data-entry" element={<DataEntry />} />
            <Route path="/data-import" element={<DataImport />} />
            <Route path="/analytics" element={<DataAnalysis />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App
