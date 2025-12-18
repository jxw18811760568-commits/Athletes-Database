import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { UsersIcon, ClipboardDocumentCheckIcon, ChartBarIcon } from '@heroicons/react/24/outline'

export default function Dashboard() {
  const [stats, setStats] = useState({
    athleteCount: 0,
    testSessionCount: 0,
    testRecordCount: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchStats() {
      try {
        const { count: athleteCount } = await supabase
          .from('athletes')
          .select('*', { count: 'exact', head: true })

        const { count: testSessionCount } = await supabase
          .from('test_sessions')
          .select('*', { count: 'exact', head: true })

        const { count: testRecordCount } = await supabase
          .from('test_records')
          .select('*', { count: 'exact', head: true })

        setStats({
          athleteCount: athleteCount || 0,
          testSessionCount: testSessionCount || 0,
          testRecordCount: testRecordCount || 0,
        })
      } catch (error) {
        console.error('Error fetching stats:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return <div>加载中...</div>
  }

  const cards = [
    { name: '运动员总数', stat: stats.athleteCount, icon: UsersIcon, color: 'bg-blue-500' },
    { name: '测试场次', stat: stats.testSessionCount, icon: ClipboardDocumentCheckIcon, color: 'bg-green-500' },
    { name: '测试记录数', stat: stats.testRecordCount, icon: ChartBarIcon, color: 'bg-purple-500' },
  ]

  return (
    <div>
      <h3 className="text-base font-semibold leading-6 text-gray-900">系统概览</h3>
      <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item) => (
          <div
            key={item.name}
            className="relative overflow-hidden rounded-lg bg-white px-4 pt-5 pb-12 shadow sm:px-6 sm:pt-6"
          >
            <dt>
              <div className={`absolute rounded-md p-3 ${item.color}`}>
                <item.icon className="h-6 w-6 text-white" aria-hidden="true" />
              </div>
              <p className="ml-16 truncate text-sm font-medium text-gray-500">{item.name}</p>
            </dt>
            <dd className="ml-16 flex items-baseline pb-1 sm:pb-7">
              <p className="text-2xl font-semibold text-gray-900">{item.stat}</p>
            </dd>
          </div>
        ))}
      </dl>
      
      <div className="mt-8">
        <h4 className="text-lg font-medium leading-6 text-gray-900 mb-4">欢迎使用体育科研数据管理系统</h4>
        <div className="bg-white shadow overflow-hidden sm:rounded-md p-6">
          <p className="text-gray-500">
            请从左侧菜单选择功能模块开始工作。您可以管理运动员档案、导入测试数据、进行数据分析或生成报告。
          </p>
        </div>
      </div>
    </div>
  )
}
