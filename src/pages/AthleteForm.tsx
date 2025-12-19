import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

export default function AthleteForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    gender: 'male',
    age: '',
    sport: '',
    height: '',
    weight: '',
  })

  useEffect(() => {
    if (id) {
      fetchAthlete()
    }
  }, [id])

  const fetchAthlete = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('athletes')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      if (data) {
        setFormData({
          name: data.name,
          gender: data.gender,
          age: data.age,
          sport: data.sport,
          height: data.height,
          weight: data.weight,
        })
      }
    } catch (error) {
      console.error('Error fetching athlete:', error)
      alert('加载运动员信息失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)
    try {
      const payload = {
        user_id: user.id,
        name: formData.name,
        gender: formData.gender,
        age: parseInt(formData.age),
        sport: formData.sport,
        height: parseFloat(formData.height),
        weight: parseFloat(formData.weight),
      }

      if (id) {
        const { error } = await supabase
          .from('athletes')
          .update(payload)
          .eq('id', id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('athletes')
          .insert([payload])
        if (error) throw error
      }

      navigate('/athletes')
    } catch (error) {
      console.error('Error saving athlete:', error)
      alert('保存失败')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="md:flex md:items-center md:justify-between mb-8">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
            {id ? '编辑运动员' : '添加运动员'}
          </h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
        <div className="grid grid-cols-6 gap-6">
          <div className="col-span-6 sm:col-span-3">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              姓名
            </label>
            <input
              type="text"
              name="name"
              id="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-base py-3 px-4"
              placeholder="请输入姓名"
            />
          </div>

          <div className="col-span-6 sm:col-span-3">
            <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
              性别
            </label>
            <select
              id="gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-base py-3 px-4 bg-white"
            >
              <option value="male">男</option>
              <option value="female">女</option>
            </select>
          </div>

          <div className="col-span-6 sm:col-span-3">
            <label htmlFor="age" className="block text-sm font-medium text-gray-700">
              年龄
            </label>
            <input
              type="number"
              name="age"
              id="age"
              required
              min="1"
              max="99"
              value={formData.age}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-base py-3 px-4"
              placeholder="0"
            />
          </div>

          <div className="col-span-6 sm:col-span-3">
            <label htmlFor="sport" className="block text-sm font-medium text-gray-700">
              运动项目
            </label>
            <input
              type="text"
              name="sport"
              id="sport"
              required
              value={formData.sport}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-base py-3 px-4"
              placeholder="例如：篮球"
            />
          </div>

          <div className="col-span-6 sm:col-span-3">
            <label htmlFor="height" className="block text-sm font-medium text-gray-700">
              身高 (cm)
            </label>
            <input
              type="number"
              name="height"
              id="height"
              required
              step="0.1"
              value={formData.height}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-base py-3 px-4"
              placeholder="0.0"
            />
          </div>

          <div className="col-span-6 sm:col-span-3">
            <label htmlFor="weight" className="block text-sm font-medium text-gray-700">
              体重 (kg)
            </label>
            <input
              type="number"
              name="weight"
              id="weight"
              required
              step="0.1"
              value={formData.weight}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-base py-3 px-4"
              placeholder="0.0"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => navigate('/athletes')}
            className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 mr-3"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            {loading ? '保存中...' : '保存'}
          </button>
        </div>
      </form>
    </div>
  )
}
