import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'

interface Athlete {
  id: string
  name: string
  gender: string
  age: number
  sport: string
  height: number
  weight: number
}

export default function AthleteList() {
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAthletes()
  }, [])

  const fetchAthletes = async () => {
    try {
      const { data, error } = await supabase
        .from('athletes')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAthletes(data || [])
    } catch (error) {
      console.error('Error fetching athletes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('确定要删除这位运动员吗？相关的测试记录也会被删除。')) return

    try {
      const { error } = await supabase.from('athletes').delete().eq('id', id)
      if (error) throw error
      setAthletes(athletes.filter((athlete) => athlete.id !== id))
    } catch (error) {
      console.error('Error deleting athlete:', error)
      alert('删除失败')
    }
  }

  if (loading) return <div>加载中...</div>

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-base font-semibold leading-6 text-gray-900">运动员管理</h1>
          <p className="mt-2 text-sm text-gray-700">
            查看和管理所有运动员的基本信息。
          </p>
        </div>
        <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
          <Link
            to="/athletes/new"
            className="block rounded-md bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <PlusIcon className="h-5 w-5 inline-block mr-1" />
            添加运动员
          </Link>
        </div>
      </div>
      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">
                      姓名
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                      性别
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                      年龄
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                      运动项目
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                      身高 (cm)
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                      体重 (kg)
                    </th>
                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">操作</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {athletes.map((athlete) => (
                    <tr key={athlete.id}>
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                        <Link to={`/athletes/${athlete.id}`} className="text-indigo-600 hover:text-indigo-900">
                          {athlete.name}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {athlete.gender === 'male' ? '男' : '女'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{athlete.age}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{athlete.sport}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{athlete.height}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{athlete.weight}</td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <Link to={`/athletes/${athlete.id}/edit`} className="text-indigo-600 hover:text-indigo-900 mr-4">
                          <PencilIcon className="h-5 w-5 inline" />
                          <span className="sr-only">编辑, {athlete.name}</span>
                        </Link>
                        <button
                          onClick={() => handleDelete(athlete.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <TrashIcon className="h-5 w-5 inline" />
                          <span className="sr-only">删除, {athlete.name}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
