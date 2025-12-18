import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

export default function AthleteDetail() {
  const { id } = useParams<{ id: string }>()
  const [athlete, setAthlete] = useState<any>(null)
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      if (!id) return

      // Fetch athlete details
      const { data: athleteData } = await supabase
        .from('athletes')
        .select('*')
        .eq('id', id)
        .single()
      
      setAthlete(athleteData)

      // Fetch test records
      const { data: recordsData } = await supabase
        .from('test_records')
        .select(`
          *,
          test_sessions (test_date),
          metrics (name, unit)
        `)
        .eq('athlete_id', id)
        .order('created_at', { ascending: true })
      
      setRecords(recordsData || [])
      setLoading(false)
    }
    fetchData()
  }, [id])

  if (loading) return <div>加载中...</div>
  if (!athlete) return <div>未找到运动员</div>

  // Process data for charts (group by metric)
  const recordsByMetric = records.reduce((acc, record) => {
    const metricName = record.metrics.name
    if (!acc[metricName]) acc[metricName] = []
    acc[metricName].push({
      date: record.test_sessions.test_date,
      value: record.value,
      unit: record.metrics.unit
    })
    return acc
  }, {} as Record<string, any[]>)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="md:flex md:items-center md:justify-between mb-8">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
            {athlete.name}
          </h2>
          <div className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:mt-0 sm:space-x-6">
            <div className="mt-2 flex items-center text-sm text-gray-500">
              {athlete.sport} | {athlete.gender === 'male' ? '男' : '女'} | {athlete.age}岁
            </div>
          </div>
        </div>
        <div className="mt-4 flex md:mt-0 md:ml-4">
          <Link
            to={`/athletes/${id}/edit`}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            编辑档案
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">身体指标</h3>
          </div>
          <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
            <dl className="sm:divide-y sm:divide-gray-200">
              <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">身高</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{athlete.height} cm</dd>
              </div>
              <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">体重</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{athlete.weight} kg</dd>
              </div>
              <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">BMI</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  {(athlete.weight / ((athlete.height / 100) * (athlete.height / 100))).toFixed(1)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="bg-white shadow sm:rounded-lg p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">近期测试记录</h3>
          <div className="flow-root">
            <ul className="-mb-8">
              {records.slice(-5).reverse().map((record, recordIdx) => (
                <li key={record.id}>
                  <div className="relative pb-8">
                    {recordIdx !== records.length - 1 ? (
                      <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                    ) : null}
                    <div className="relative flex space-x-3">
                      <div>
                        <span className="h-8 w-8 rounded-full bg-indigo-500 flex items-center justify-center ring-8 ring-white">
                          <span className="text-white text-xs">测</span>
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                        <div>
                          <p className="text-sm text-gray-500">
                            {record.metrics.name}: <span className="font-medium text-gray-900">{record.value} {record.metrics.unit}</span>
                          </p>
                        </div>
                        <div className="text-right text-sm whitespace-nowrap text-gray-500">
                          <time dateTime={record.created_at}>{record.test_sessions.test_date}</time>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">数据趋势</h3>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Object.entries(recordsByMetric).map(([metricName, data]) => (
            <div key={metricName} className="bg-white shadow sm:rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-500 mb-2">{metricName}</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data as any[]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
