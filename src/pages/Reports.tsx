import React, { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { PrinterIcon } from '@heroicons/react/24/outline'
import { useReactToPrint } from 'react-to-print'

export default function Reports() {
  const { user } = useAuth()
  const componentRef = useRef<HTMLDivElement>(null)
  
  const [loading, setLoading] = useState(true)
  const [athletes, setAthletes] = useState<any[]>([])
  const [selectedAthlete, setSelectedAthlete] = useState('')
  
  const [reportData, setReportData] = useState<{
    athlete: any
    recentTests: any[]
    summary: any
  } | null>(null)

  useEffect(() => {
    async function fetchAthletes() {
      const { data } = await supabase.from('athletes').select('id, name').order('name')
      setAthletes(data || [])
      if (data && data.length > 0) {
        setSelectedAthlete(data[0].id)
      }
      setLoading(false)
    }
    fetchAthletes()
  }, [])

  useEffect(() => {
    if (selectedAthlete) {
      generateReport()
    }
  }, [selectedAthlete])

  const generateReport = async () => {
    try {
      // Fetch Athlete Info
      const { data: athlete } = await supabase
        .from('athletes')
        .select('*')
        .eq('id', selectedAthlete)
        .single()

      // Fetch Recent Test Records
      const { data: records } = await supabase
        .from('test_records')
        .select(`
          value,
          metric:metrics (name, unit),
          session:test_sessions (test_date, title)
        `)
        .eq('athlete_id', selectedAthlete)
        .order('created_at', { ascending: false })
        .limit(20)

      setReportData({
        athlete,
        recentTests: records || [],
        summary: {} // Calculate stats if needed
      })
    } catch (error) {
      console.error('Error generating report:', error)
    }
  }

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
  })

  if (loading) return <div>加载中...</div>

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="md:flex md:items-center md:justify-between mb-8 print:hidden">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
            报告生成
          </h1>
        </div>
        <div className="mt-4 flex md:mt-0 md:ml-4">
          <button
            onClick={handlePrint}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <PrinterIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
            打印报告
          </button>
        </div>
      </div>

      <div className="bg-white p-4 shadow sm:rounded-lg mb-8 print:hidden">
        <label className="block text-sm font-medium text-gray-700">选择运动员</label>
        <select
          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
          value={selectedAthlete}
          onChange={(e) => setSelectedAthlete(e.target.value)}
        >
          {athletes.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      {/* Report Preview Area */}
      {reportData && (
        <div className="bg-white shadow sm:rounded-lg p-8 print:shadow-none" ref={componentRef}>
          <div className="border-b border-gray-200 pb-5 mb-5">
            <h2 className="text-3xl font-bold text-gray-900">运动员测试报告</h2>
            <p className="mt-2 max-w-4xl text-sm text-gray-500">
              生成日期: {new Date().toLocaleDateString()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-4 mb-8">
            <div>
              <dt className="text-sm font-medium text-gray-500">姓名</dt>
              <dd className="mt-1 text-lg text-gray-900">{reportData.athlete.name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">项目</dt>
              <dd className="mt-1 text-lg text-gray-900">{reportData.athlete.sport}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">年龄</dt>
              <dd className="mt-1 text-lg text-gray-900">{reportData.athlete.age}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">性别</dt>
              <dd className="mt-1 text-lg text-gray-900">{reportData.athlete.gender === 'male' ? '男' : '女'}</dd>
            </div>
          </div>

          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">近期测试记录</h3>
          <div className="flex flex-col">
            <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
              <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          日期
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          测试名称
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          指标
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          数值
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportData.recentTests.map((record, idx) => (
                        <tr key={idx}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {record.session.test_date}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {record.session.title}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {record.metric.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {record.value} {record.metric.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-8 text-sm text-gray-500 text-center">
             - 报告结束 -
          </div>
        </div>
      )}
    </div>
  )
}
