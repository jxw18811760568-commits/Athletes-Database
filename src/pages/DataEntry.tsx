import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { format } from 'date-fns'

interface Athlete {
  id: string
  name: string
}

interface Metric {
  id: string
  name: string
  unit: string
  category: string
}

export default function DataEntry() {
  const { user } = useAuth()
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [selectedAthlete, setSelectedAthlete] = useState('')
  const [testDate, setTestDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [testTitle, setTestTitle] = useState('日常测试')
  const [metricValues, setMetricValues] = useState<Record<string, string>>({})

  useEffect(() => {
    async function fetchData() {
      try {
        const { data: athletesData } = await supabase
          .from('athletes')
          .select('id, name')
          .order('name')

        const { data: metricsData } = await supabase
          .from('metrics')
          .select('*')
          .eq('is_active', true)
          .order('category')

        setAthletes(athletesData || [])
        setMetrics(metricsData || [])
        if (athletesData && athletesData.length > 0) {
          setSelectedAthlete(athletesData[0].id)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleMetricChange = (metricId: string, value: string) => {
    setMetricValues((prev) => ({ ...prev, [metricId]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedAthlete) return

    setSubmitting(true)
    try {
      // 1. Create Test Session
      const { data: sessionData, error: sessionError } = await supabase
        .from('test_sessions')
        .insert([
          {
            user_id: user.id,
            title: testTitle,
            test_date: testDate,
            description: 'Manual Entry',
          },
        ])
        .select()
        .single()

      if (sessionError) throw sessionError

      // 2. Create Test Records
      const records = Object.entries(metricValues)
        .filter(([_, value]) => value !== '')
        .map(([metricId, value]) => ({
          athlete_id: selectedAthlete,
          test_session_id: sessionData.id,
          metric_id: metricId,
          value: parseFloat(value),
        }))

      if (records.length > 0) {
        const { error: recordsError } = await supabase
          .from('test_records')
          .insert(records)

        if (recordsError) throw recordsError
      }

      alert('数据录入成功！')
      // Reset form (keep date and title for convenience, or reset? Let's clear values)
      setMetricValues({})
    } catch (error) {
      console.error('Error submitting data:', error)
      alert('录入失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div>加载中...</div>

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate mb-8">
        数据录入
      </h1>

      <form onSubmit={handleSubmit} className="space-y-8 divide-y divide-gray-200 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
        <div className="space-y-6">
          <div>
            <h3 className="text-lg leading-6 font-medium text-gray-900">测试信息</h3>
            <p className="mt-1 text-sm text-gray-500">
              请选择运动员并填写本次测试的基本信息。
            </p>
          </div>

          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-3">
              <label htmlFor="athlete" className="block text-sm font-medium text-gray-700">
                运动员
              </label>
              <select
                id="athlete"
                name="athlete"
                required
                value={selectedAthlete}
                onChange={(e) => setSelectedAthlete(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
              >
                {athletes.map((athlete) => (
                  <option key={athlete.id} value={athlete.id}>
                    {athlete.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="test_date" className="block text-sm font-medium text-gray-700">
                测试日期
              </label>
              <input
                type="date"
                name="test_date"
                id="test_date"
                required
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-6">
              <label htmlFor="test_title" className="block text-sm font-medium text-gray-700">
                测试名称/批次
              </label>
              <input
                type="text"
                name="test_title"
                id="test_title"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
              />
            </div>
          </div>
        </div>

        <div className="pt-8">
          <div>
            <h3 className="text-lg leading-6 font-medium text-gray-900">测试指标</h3>
            <p className="mt-1 text-sm text-gray-500">
              请输入各项测试的数值结果。
            </p>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
            {metrics.map((metric) => (
              <div key={metric.id}>
                <label htmlFor={metric.id} className="block text-sm font-medium text-gray-700">
                  {metric.name} ({metric.unit}) <span className="text-gray-400 text-xs">- {metric.category}</span>
                </label>
                <div className="mt-1">
                  <input
                    type="number"
                    step="0.01"
                    name={metric.id}
                    id={metric.id}
                    value={metricValues[metric.id] || ''}
                    onChange={(e) => handleMetricChange(metric.id, e.target.value)}
                    className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
                    placeholder="输入数值"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-5">
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {submitting ? '保存中...' : '保存数据'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
