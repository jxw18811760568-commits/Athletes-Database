import React, { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { session } = useAuth()

  useEffect(() => {
    // Check if we have a session. If not, the link might be invalid or expired.
    // However, give it a moment for AuthContext to sync.
    // We can rely on the fact that if the user lands here from a valid magic link, 
    // Supabase client should have established a session.
    
    // Note: We don't redirect immediately to allow session restoration
  }, [session])

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    try {
      if (!session) {
        throw new Error('无法验证您的身份，链接可能已过期或无效。请重新发送重置邮件。')
      }

      const { error } = await supabase.auth.updateUser({
        password: password
      })

      if (error) throw error

      setMessage('密码修改成功！正在跳转到主页...')
      setTimeout(() => {
        navigate('/')
      }, 2000)
    } catch (err: any) {
      setError(err.message || '重置密码失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            设置新密码
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            请输入您的新密码
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleReset}>
          <input type="hidden" name="remember" value="true" />
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="password" className="sr-only">
                新密码
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="请输入新密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? '处理中...' : '更新密码'}
            </button>
          </div>

          {message && (
            <div className="text-center text-sm text-green-600 mt-2">
              {message}
            </div>
          )}

          {error && (
            <div className="text-center text-sm text-red-600 mt-2">
              {error}
            </div>
          )}
          
          <div className="text-center text-sm">
             <button
               type="button" 
               onClick={() => navigate('/login')}
               className="font-medium text-indigo-600 hover:text-indigo-500"
             >
               返回登录
             </button>
          </div>
        </form>
      </div>
    </div>
  )
}
