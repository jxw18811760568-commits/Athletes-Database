import React, { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useNavigate } from 'react-router-dom'

type AuthMode = 'login' | 'signup' | 'forgot_password'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'error' | 'success'>('error')
  const [mode, setMode] = useState<AuthMode>('login')
  const navigate = useNavigate()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setMessageType('error')

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        })
        if (error) throw error
        setMessageType('success')
        setMessage('注册成功！请检查您的邮箱以验证账户。')
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        navigate('/')
      } else if (mode === 'forgot_password') {
        const redirectTo = `${window.location.origin}/reset-password`
        console.log('Sending password reset email with redirect URL:', redirectTo)
        
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo,
        })
        if (error) throw error
        setMessageType('success')
        setMessage('密码重置邮件已发送，请检查您的邮箱。')
      }
    } catch (error: any) {
      setMessageType('error')
      setMessage(error.message || '发生错误')
    } finally {
      setLoading(false)
    }
  }

  const toggleMode = (newMode: AuthMode) => {
    setMode(newMode)
    setMessage('')
    setMessageType('error')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {mode === 'login' && '登录系统'}
            {mode === 'signup' && '注册账户'}
            {mode === 'forgot_password' && '重置密码'}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            体育科研数据管理系统
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleAuth}>
          <input type="hidden" name="remember" value="true" />
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email-address" className="sr-only">
                邮箱地址
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className={`appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 ${
                  mode === 'forgot_password' ? 'rounded-md' : 'rounded-t-md'
                } focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm`}
                placeholder="邮箱地址"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {mode !== 'forgot_password' && (
              <div>
                <label htmlFor="password" className="sr-only">
                  密码
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            {mode === 'login' && (
              <div className="text-sm">
                <button
                  type="button"
                  onClick={() => toggleMode('forgot_password')}
                  className="font-medium text-indigo-600 hover:text-indigo-500"
                >
                  忘记密码？
                </button>
              </div>
            )}
            {mode === 'forgot_password' && (
               <div className="text-sm">
                <button
                  type="button"
                  onClick={() => toggleMode('login')}
                  className="font-medium text-indigo-600 hover:text-indigo-500"
                >
                  返回登录
                </button>
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? '处理中...' : 
                mode === 'login' ? '登录' : 
                mode === 'signup' ? '注册' : 
                '发送重置邮件'}
            </button>
          </div>

          <div className="text-sm text-center">
            {mode === 'login' ? (
              <button
                type="button"
                className="font-medium text-indigo-600 hover:text-indigo-500"
                onClick={() => toggleMode('signup')}
              >
                没有账号？去注册
              </button>
            ) : mode === 'signup' ? (
              <button
                type="button"
                className="font-medium text-indigo-600 hover:text-indigo-500"
                onClick={() => toggleMode('login')}
              >
                已有账号？去登录
              </button>
            ) : null}
          </div>

          {message && (
            <div className={`text-center text-sm mt-2 ${messageType === 'success' ? 'text-green-600' : 'text-red-600'}`}>
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
