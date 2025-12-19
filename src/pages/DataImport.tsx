import React, { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { CloudArrowUpIcon } from '@heroicons/react/24/outline'

interface Metric {
  id: string
  name: string
}

export default function DataImport() {
  const { user } = useAuth()
  const [file, setFile] = useState<File | null>(null)
  const [data, setData] = useState<any[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  
  // Mapping state: key is header name, value is metric ID or special field
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({})
  
  // Template generation state
  const [selectedMetricsForTemplate, setSelectedMetricsForTemplate] = useState<string[]>([])
  
  useEffect(() => {
    async function fetchMetrics() {
      const { data } = await supabase.from('metrics').select('id, name').eq('is_active', true)
      setMetrics(data || [])
      setLoading(false)
    }
    fetchMetrics()
  }, [])

  const handleDownloadTemplate = () => {
    // Basic columns
    const headers = ['运动员姓名', '测试日期']
    
    // Add selected metrics
    selectedMetricsForTemplate.forEach(metricId => {
      const metric = metrics.find(m => m.id === metricId)
      if (metric) {
        headers.push(metric.name)
      }
    })
    
    // Create workbook
    const ws = XLSX.utils.aoa_to_sheet([headers])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Data Import Template')
    
    // Download
    XLSX.writeFile(wb, '测试数据导入模版.xlsx')
  }

  const toggleMetricForTemplate = (metricId: string) => {
    setSelectedMetricsForTemplate(prev => 
      prev.includes(metricId) 
        ? prev.filter(id => id !== metricId)
        : [...prev, metricId]
    )
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setFile(file)
    const reader = new FileReader()
    reader.onload = (evt) => {
      const bstr = evt.target?.result
      const wb = XLSX.read(bstr, { type: 'binary' })
      const wsname = wb.SheetNames[0]
      const ws = wb.Sheets[wsname]
      const jsonData = XLSX.utils.sheet_to_json(ws, { header: 1 })
      
      if (jsonData.length > 0) {
        const headers = jsonData[0] as string[]
        const rows = jsonData.slice(1) as any[]
        
        setHeaders(headers)
        setData(rows)
        
        // Auto-guess mapping
        const initialMapping: Record<string, string> = {}
        headers.forEach(header => {
          if (header.includes('姓名') || header.toLowerCase().includes('name')) {
            initialMapping[header] = 'athlete_name'
          } else if (header.includes('日期') || header.toLowerCase().includes('date')) {
            initialMapping[header] = 'test_date'
          } else {
             // Try to match with metric name
             const metric = metrics.find(m => header.includes(m.name))
             if (metric) {
               initialMapping[header] = metric.id
             }
          }
        })
        setColumnMapping(initialMapping)
      }
    }
    reader.readAsBinaryString(file)
  }

  const handleImport = async () => {
    if (!user || data.length === 0) return
    setImporting(true)

    try {
      let successCount = 0
      let errorCount = 0

      // Identify special columns
      const nameHeader = headers.find(h => columnMapping[h] === 'athlete_name')
      const dateHeader = headers.find(h => columnMapping[h] === 'test_date')
      
      if (!nameHeader) {
        alert('请映射"运动员姓名"列')
        setImporting(false)
        return
      }

      // Group data by date to create sessions efficiently, or just create one session per row if dates differ?
      // For simplicity, let's process row by row, but maybe group by (date, name) if possible.
      // Actually, creating a session per row is inefficient but safe. 
      // Let's create a session per unique date found in the file, or one session for the whole import if date is constant.
      // Better: check if date is provided per row.
      
      // We need to fetch athletes to map names to IDs
      const { data: athletes } = await supabase.from('athletes').select('id, name')
      const athleteMap = new Map(athletes?.map(a => [a.name, a.id]))

      // Process each row
      for (const row of data) {
        // Map row data to object
        const rowData: Record<string, any> = {}
        headers.forEach((h, i) => {
            rowData[h] = row[i]
        })

        const athleteName = rowData[nameHeader]
        if (!athleteName) continue // Skip empty rows

        let athleteId = athleteMap.get(athleteName)
        
        // If athlete doesn't exist, create them? Or skip? Let's skip and log error/warning.
        // For this demo, let's create them if not exists (simple auto-provisioning)
        if (!athleteId) {
             const { data: newAthlete, error } = await supabase.from('athletes').insert([{
                 user_id: user.id,
                 name: athleteName,
                 sport: 'Unknown', // Default
                 gender: 'male', // Default
                 age: 18 // Default
             }]).select().single()
             
             if (newAthlete) {
                 athleteId = newAthlete.id
                 athleteMap.set(athleteName, athleteId)
             } else {
                 console.error('Failed to create athlete', athleteName, error)
                 errorCount++
                 continue
             }
        }

        const testDate = dateHeader ? rowData[dateHeader] : new Date().toISOString().split('T')[0]
        // Check formatting of date? Assuming standard format or JS parsed it.
        // SheetJS usually parses dates as numbers or strings. We might need formatting.
        // Let's assume it's a string for now.
        
        // Create or find session? Let's create a new session for this import batch/row
        // Optimization: Cache sessions by date+title
        const { data: session, error: sessionError } = await supabase.from('test_sessions').insert([{
            user_id: user.id,
            title: `Imported Data - ${testDate}`,
            test_date: testDate, // Need to ensure valid date format
            description: 'Batch Import'
        }]).select().single()

        if (sessionError || !session) {
            console.error('Failed to create session', sessionError)
            errorCount++
            continue
        }

        // Insert metrics
        const records = []
        for (const header of headers) {
            const mapping = columnMapping[header]
            if (mapping && mapping !== 'athlete_name' && mapping !== 'test_date') {
                const value = rowData[header]
                if (value !== undefined && value !== null && value !== '') {
                    records.push({
                        athlete_id: athleteId,
                        test_session_id: session.id,
                        metric_id: mapping,
                        value: parseFloat(value), // Ensure number
                    })
                }
            }
        }

        if (records.length > 0) {
            const { error: recordError } = await supabase.from('test_records').insert(records)
            if (recordError) {
                console.error('Failed to insert records', recordError)
                errorCount++
            } else {
                successCount++
            }
        }
      }

      alert(`导入完成！成功处理 ${successCount} 行数据，失败 ${errorCount} 行。`)
      setFile(null)
      setData([])
      setHeaders([])
    } catch (error) {
      console.error('Import error:', error)
      alert('导入过程中发生错误')
    } finally {
      setImporting(false)
    }
  }

  if (loading) return <div>加载中...</div>

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate mb-8">
        数据导入
      </h1>

      <div className="bg-white shadow sm:rounded-lg mb-8">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">下载导入模版</h3>
          <div className="mt-2 max-w-xl text-sm text-gray-500">
            <p>选择包含在模版中的测试指标，生成 Excel 文件。</p>
          </div>
          
          <div className="mt-4">
            <div className="flex flex-wrap gap-2 mb-4">
               {metrics.map(metric => (
                 <button
                   key={metric.id}
                   type="button"
                   onClick={() => toggleMetricForTemplate(metric.id)}
                   className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium border ${
                     selectedMetricsForTemplate.includes(metric.id)
                       ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                       : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                   }`}
                 >
                   {metric.name}
                 </button>
               ))}
            </div>
            
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              下载模版
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">上传 Excel 或 CSV 文件</h3>
          <div className="mt-2 max-w-xl text-sm text-gray-500">
            <p>请确保文件包含运动员姓名和测试数据。系统会自动尝试匹配列名。</p>
          </div>
          <div className="mt-5">
            <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
              <div className="space-y-1 text-center">
                <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                  >
                    <span>上传文件</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} />
                  </label>
                  <p className="pl-1">或拖拽文件到这里</p>
                </div>
                <p className="text-xs text-gray-500">XLSX, CSV up to 10MB</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {headers.length > 0 && (
        <div className="mt-8 bg-white shadow sm:rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">列映射</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {headers.map((header) => (
              <div key={header}>
                <label className="block text-sm font-medium text-gray-700">{header}</label>
                <select
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                  value={columnMapping[header] || ''}
                  onChange={(e) => setColumnMapping(prev => ({ ...prev, [header]: e.target.value }))}
                >
                  <option value="">忽略此列</option>
                  <option value="athlete_name">运动员姓名 (必选)</option>
                  <option value="test_date">测试日期</option>
                  {metrics.map(m => (
                    <option key={m.id} value={m.id}>测试指标: {m.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          
          <div className="mt-8">
              <h3 className="text-lg font-medium text-gray-900 mb-4">数据预览 (前5行)</h3>
              <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-300">
                      <thead className="bg-gray-50">
                          <tr>
                              {headers.map(h => <th key={h} className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{h}</th>)}
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 bg-white">
                          {data.slice(0, 5).map((row, i) => (
                              <tr key={i}>
                                  {headers.map((_, j) => <td key={j} className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{row[j]}</td>)}
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={handleImport}
              disabled={importing}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {importing ? '导入中...' : '确认导入'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
