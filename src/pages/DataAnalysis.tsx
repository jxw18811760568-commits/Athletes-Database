import React, { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts'
import { Download } from 'lucide-react'
import * as XLSX from 'xlsx'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

export default function DataAnalysis() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [athletes, setAthletes] = useState<any[]>([])
  const [metrics, setMetrics] = useState<any[]>([])
  
  // Selection state
  const [selectedAthlete, setSelectedAthlete] = useState('')
  const [selectedMetric, setSelectedMetric] = useState('')

  // Chart data state
  const [trendData, setTrendData] = useState<any[]>([])
  const [radarData, setRadarData] = useState<any[]>([])

  useEffect(() => {
    async function initData() {
      const { data: athletesData } = await supabase.from('athletes').select('id, name').order('name')
      const { data: metricsData } = await supabase.from('metrics').select('*').eq('is_active', true)
      
      setAthletes(athletesData || [])
      setMetrics(metricsData || [])
      
      if (athletesData && athletesData.length > 0) {
        setSelectedAthlete(athletesData[0].id)
      }
      if (metricsData && metricsData.length > 0) {
        setSelectedMetric(metricsData[0].id)
      }
      setLoading(false)
    }
    initData()
  }, [])

  useEffect(() => {
    if (selectedAthlete && selectedMetric) {
      fetchTrendData()
    }
  }, [selectedAthlete, selectedMetric])

  useEffect(() => {
    if (selectedAthlete) {
      fetchRadarData()
    }
  }, [selectedAthlete])

  const fetchTrendData = async () => {
    try {
      const { data, error } = await supabase
        .from('test_records')
        .select(`
          value,
          test_sessions (
            test_date
          )
        `)
        .eq('athlete_id', selectedAthlete)
        .eq('metric_id', selectedMetric)
        .order('created_at', { ascending: true }) // Should order by test_date, but let's sort in JS
      
      if (error) throw error
      
      const formattedData = data
        .map((item: any) => ({
          date: item.test_sessions.test_date,
          value: item.value,
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

      setTrendData(formattedData)
    } catch (error) {
      console.error('Error fetching trend data:', error)
    }
  }

  const fetchRadarData = async () => {
    try {
      // Get latest records for each metric for the athlete
      // This is a bit complex in Supabase query without raw SQL or views.
      // We'll fetch all records and filter for latest in JS for simplicity.
      
      const { data, error } = await supabase
        .from('test_records')
        .select(`
          value,
          metric_id,
          test_sessions ( test_date )
        `)
        .eq('athlete_id', selectedAthlete)
        .order('created_at', { ascending: false })

      if (error) throw error

      const latestRecords: Record<string, any> = {}
      data?.forEach((item: any) => {
        if (!latestRecords[item.metric_id]) {
          latestRecords[item.metric_id] = item
        }
      })

      // Normalize data (0-100 scale based on metric min/max)
      const chartData = metrics.map((metric) => {
        const record = latestRecords[metric.id]
        const value = record ? record.value : 0
        const min = metric.min_value || 0
        const max = metric.max_value || 100
        
        let normalized = 0
        
        // Check if lower is better (e.g. speed in seconds)
        const isLowerBetter = metric.unit?.includes('秒') || metric.category === 'speed' || metric.category === 'agility'
        
        if (record) {
            if (isLowerBetter) {
                // For time-based metrics: min is the "best" (fastest), max is "worst" (slowest) usually.
                // But in metric definition, min_value usually means the lower bound of valid range.
                // Let's assume min_value in DB is the "best performance" (smallest number) 
                // and max_value is the "worst performance" (largest number) for the scale.
                // Formula: (max - value) / (max - min) * 100
                normalized = ((max - value) / (max - min)) * 100
            } else {
                // Higher is better (strength, power, etc.)
                // Formula: (value - min) / (max - min) * 100
                normalized = ((value - min) / (max - min)) * 100
            }
            // Clamp between 0 and 100
            normalized = Math.max(0, Math.min(100, normalized))
        }

        return {
          subject: metric.name,
          A: normalized,
          fullMark: 100,
          originalValue: value, // For tooltip
          unit: metric.unit // For tooltip
        }
      })

      setRadarData(chartData)
    } catch (error) {
      console.error('Error fetching radar data:', error)
    }
  }

  const handleExport = () => {
    if (!selectedAthlete) return

    const workbook = XLSX.utils.book_new()
    const athleteName = athletes.find(a => a.id === selectedAthlete)?.name || 'Unknown'

    // 1. Prepare Radar Data (Skills/Comprehensive)
    const radarSheetData = radarData.map(item => ({
      '指标名称': item.subject,
      '原始数值': item.originalValue,
      '单位': item.unit,
      '评分 (0-100)': parseFloat(item.A.toFixed(1))
    }))
    const radarSheet = XLSX.utils.json_to_sheet(radarSheetData)
    XLSX.utils.book_append_sheet(workbook, radarSheet, '综合能力分析')

    // 2. Prepare Trend Data (Current Selected Metric)
    const currentMetricName = metrics.find(m => m.id === selectedMetric)?.name || 'Metric'
    const trendSheetData = trendData.map(item => ({
      '测试日期': item.date,
      '数值': item.value,
      '指标': currentMetricName
    }))
    const trendSheet = XLSX.utils.json_to_sheet(trendSheetData)
    XLSX.utils.book_append_sheet(workbook, trendSheet, '趋势分析')

    // Generate file
    XLSX.writeFile(workbook, `${athleteName}-数据分析报告.xlsx`)
  }

  if (loading) return <div>加载中...</div>

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
          数据分析
        </h1>
        <p className="mt-2 text-sm text-gray-700">
            选择运动员和指标以查看详细分析。
        </p>
      </div>

      <div className="bg-white p-4 shadow sm:rounded-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="w-full sm:w-1/3">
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
          <button
            onClick={handleExport}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <Download className="h-4 w-4 mr-2" />
            导出分析报告
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Trend Chart */}
        <div className="bg-white p-6 shadow sm:rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium leading-6 text-gray-900">趋势分析</h3>
            <div className="w-48">
              <select
                className="block w-full pl-3 pr-10 py-1 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                value={selectedMetric}
                onChange={(e) => setSelectedMetric(e.target.value)}
              >
                {metrics.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="value" name="测试数值" stroke="#8884d8" activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart */}
        <div className="bg-white p-6 shadow sm:rounded-lg">
          <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">技能雷达图 (最新数据)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" />
                <PolarRadiusAxis angle={30} domain={[0, 100]} />
                <Radar name={athletes.find(a => a.id === selectedAthlete)?.name} dataKey="A" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
                <Legend />
                <Tooltip 
                  formatter={(value, name, props) => {
                    const originalValue = props.payload.originalValue;
                    const unit = props.payload.unit || '';
                    return [`${originalValue} ${unit}`, '测试成绩']
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
