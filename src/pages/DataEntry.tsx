import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { format } from 'date-fns'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'

interface Athlete {
  id: string
  name: string
}

interface Metric {
  id: string
  name: string
  unit: string
  category: string
  min_value?: number
  max_value?: number
}

// Sortable Item Component
interface SortableMetricItemProps {
  id: string
  metric: Metric
  value: string
  onChange: (value: string) => void
}

function SortableMetricItem({ id, metric, value, onChange }: SortableMetricItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative bg-white border rounded-lg p-4 shadow-sm transition-shadow ${
        isDragging ? 'shadow-lg ring-2 ring-indigo-500 border-indigo-500' : 'border-gray-200 hover:shadow-md'
      }`}
    >
      <div className="flex items-center space-x-3">
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="cursor-move text-gray-400 hover:text-gray-600 touch-none flex-shrink-0"
        >
          <GripVertical size={20} />
        </div>
        
        <div className="flex-1">
          <label htmlFor={metric.id} className="block text-sm font-medium text-gray-700 mb-1">
            {metric.name} {metric.unit && `(${metric.unit})`} <span className="text-gray-400 text-xs ml-1">- {metric.category}</span>
          </label>
          <input
            type="number"
            step="0.01"
            name={metric.id}
            id={metric.id}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
            placeholder="输入数值"
          />
        </div>
      </div>
    </div>
  )
}

export default function DataEntry() {
  const { user } = useAuth()
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Add Metric Modal State
  const [showAddMetricModal, setShowAddMetricModal] = useState(false)
  const [newMetric, setNewMetric] = useState({
    name: '',
    unit: '',
    category: 'other',
    min_value: '',
    max_value: '',
    value: '' // The value for the current test session
  })
  const [addingMetric, setAddingMetric] = useState(false)

  const [selectedAthlete, setSelectedAthlete] = useState('')
  const [testDate, setTestDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [testTitle, setTestTitle] = useState('日常测试')
  const [metricValues, setMetricValues] = useState<Record<string, string>>({})

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      setMetrics((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id)
        const newIndex = items.findIndex((item) => item.id === over.id)

        return arrayMove(items, oldIndex, newIndex)
      })
    }
  }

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

  const handleAddMetric = async () => {
    if (!newMetric.name || !newMetric.category) {
      alert('请填写名称和类别')
      return
    }
    
    setAddingMetric(true)
    try {
      // Insert new metric
      const { data, error } = await supabase
        .from('metrics')
        .insert([{
          name: newMetric.name,
          unit: newMetric.unit || null,
          category: newMetric.category,
          min_value: newMetric.min_value ? parseFloat(newMetric.min_value) : null,
          max_value: newMetric.max_value ? parseFloat(newMetric.max_value) : null,
          is_active: true
        }])
        .select()
        .single()
        
      if (error) throw error
      
      // Update metrics list
      const addedMetric: Metric = {
        id: data.id,
        name: data.name,
        unit: data.unit,
        category: data.category,
        min_value: data.min_value,
        max_value: data.max_value
      }
      
      setMetrics(prev => [...prev, addedMetric])
      
      // If value provided, set it
      if (newMetric.value) {
        setMetricValues(prev => ({ ...prev, [data.id]: newMetric.value }))
      }
      
      // Reset and close
      setNewMetric({
        name: '',
        unit: '',
        category: 'other',
        min_value: '',
        max_value: '',
        value: ''
      })
      setShowAddMetricModal(false)
      
    } catch (error) {
      console.error('Error adding metric:', error)
      alert('添加测试指标失败')
    } finally {
      setAddingMetric(false)
    }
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
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg leading-6 font-medium text-gray-900">测试指标</h3>
              <p className="mt-1 text-sm text-gray-500">
                请输入各项测试的数值结果。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddMetricModal(true)}
              className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              + 添加测试
            </button>
          </div>
          <div className="mt-6">
            <DndContext 
              sensors={sensors} 
              collisionDetection={closestCenter} 
              onDragEnd={handleDragEnd}
            >
              <SortableContext 
                items={metrics.map(m => m.id)} 
                strategy={rectSortingStrategy}
              >
                <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
                  {metrics.map((metric) => (
                    <SortableMetricItem
                      key={metric.id}
                      id={metric.id}
                      metric={metric}
                      value={metricValues[metric.id] || ''}
                      onChange={(value) => handleMetricChange(metric.id, value)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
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

      {showAddMetricModal && (
        <div className="fixed z-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowAddMetricModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
              <div>
                <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">添加新测试指标</h3>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">测试名称</label>
                    <input
                      type="text"
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      value={newMetric.name}
                      onChange={(e) => setNewMetric({ ...newMetric, name: e.target.value })}
                      placeholder="例如：30米跑"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">本次数值 (可选)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      value={newMetric.value}
                      onChange={(e) => setNewMetric({ ...newMetric, value: e.target.value })}
                      placeholder="输入本次测试结果，将自动填入下方表单"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">单位</label>
                      <input
                        type="text"
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        value={newMetric.unit}
                        onChange={(e) => setNewMetric({ ...newMetric, unit: e.target.value })}
                        placeholder="例如：秒, kg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">类别</label>
                      <select
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        value={newMetric.category}
                        onChange={(e) => setNewMetric({ ...newMetric, category: e.target.value })}
                      >
                        <option value="speed">速度 (Speed)</option>
                        <option value="strength">力量 (Strength)</option>
                        <option value="endurance">耐力 (Endurance)</option>
                        <option value="agility">灵敏 (Agility)</option>
                        <option value="flexibility">柔韧 (Flexibility)</option>
                        <option value="other">其他 (Other)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">最小值 (参考)</label>
                      <input
                        type="number"
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        value={newMetric.min_value}
                        onChange={(e) => setNewMetric({ ...newMetric, min_value: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">最大值 (参考)</label>
                      <input
                        type="number"
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        value={newMetric.max_value}
                        onChange={(e) => setNewMetric({ ...newMetric, max_value: e.target.value })}
                        placeholder="100"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                <button
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:col-start-2 sm:text-sm"
                  onClick={handleAddMetric}
                  disabled={addingMetric}
                >
                  {addingMetric ? '添加中...' : '添加'}
                </button>
                <button
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:col-start-1 sm:text-sm"
                  onClick={() => setShowAddMetricModal(false)}
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
