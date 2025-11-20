'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MagnifyingGlassIcon, PencilIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'

interface Question {
  id: string
  question_key: string
  question_text: string
  category_id: string
  category_name?: string
  category_icon?: string
  input_type: string
  is_required: boolean
  is_extra_question: boolean
  mapping?: {
    id: string
    excel_cell: string
    excel_sheet: string
    mapping_type: string
    notes: string
  }
}

export default function PWNMappingPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [filteredQuestions, setFilteredQuestions] = useState<Question[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showMappingModal, setShowMappingModal] = useState(false)
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null)
  const [mappingForm, setMappingForm] = useState({
    excel_cell: '',
    excel_sheet: 'Output',
    mapping_type: 'direct',
    notes: ''
  })
  const [pwn_required, setPwn_required] = useState(false)

  // PWN 1.2 Template Sheets
  const PWN_SHEETS = [
    'Output',
    'Grafieken',
    'Huurinkomsten',
    'Eigen woning',
    'Overig onroerend goed',
    'Spaargeld',
    'Effectenportefeuilles',
    'Private Equity',
    'Overige bezittingen',
    'Ondernemingen',
    'Schulden',
  ]

  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    filterQuestions()
  }, [questions, searchQuery, selectedCategory])

  const fetchData = async () => {
    try {
      // Fetch categories
      const { data: categoriesData } = await supabase
        .from('categories')
        .select('*')
        .order('order_index')

      const categoriesList = categoriesData || []
      setCategories(categoriesList)
      
      // Set first category as default if available
      if (categoriesList.length > 0 && !selectedCategory) {
        setSelectedCategory(categoriesList[0].id)
      }

      // Fetch questions with mappings
      const { data: questionsData } = await supabase
        .from('questions')
        .select(`
          *,
          category:categories(name, display_name, icon),
          pwn_mappings(id, excel_cell, excel_sheet, mapping_type, notes)
        `)
        .order('order_index')

      const formattedQuestions = questionsData?.map((q: any) => ({
        id: q.id,
        question_key: q.question_key,
        question_text: q.question_text,
        category_id: q.category_id,
        category_name: q.category?.display_name,
        category_icon: q.category?.icon,
        input_type: q.input_type,
        is_required: q.is_required,
        is_extra_question: q.is_extra_question,
        pwn_required: q.pwn_required,
        mapping: q.pwn_mappings?.[0] || null
      })) || []

      setQuestions(formattedQuestions)
      setFilteredQuestions(formattedQuestions)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterQuestions = () => {
    let filtered = [...questions]

    // Filter by category (required - no "all" option)
    if (selectedCategory) {
      filtered = filtered.filter(q => q.category_id === selectedCategory)
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(q =>
        q.question_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.question_key.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredQuestions(filtered)
  }

  const openMappingModal = (question: Question) => {
    setSelectedQuestion(question)
    setPwn_required(question.pwn_required === true)
    setMappingForm({
      excel_cell: question.mapping?.excel_cell || '',
      excel_sheet: question.mapping?.excel_sheet || 'Berekeningen',
      mapping_type: question.mapping?.mapping_type || 'direct',
      notes: question.mapping?.notes || ''
    })
    setShowMappingModal(true)
  }

  const closeMappingModal = () => {
    setShowMappingModal(false)
    setSelectedQuestion(null)
    setMappingForm({
      excel_cell: '',
      excel_sheet: 'Output',
      mapping_type: 'direct',
      notes: ''
    })
  }

  const saveMapping = async () => {
    if (!selectedQuestion) return

    try {
      console.log('💾 Saving mapping...', {
        questionId: selectedQuestion.id,
        questionKey: selectedQuestion.question_key,
        hasExistingMapping: !!selectedQuestion.mapping,
        excelCell: mappingForm.excel_cell,
        excelSheet: mappingForm.excel_sheet,
        pwnRequired: pwn_required
      })

      if (selectedQuestion.mapping) {
        // Update existing mapping
        console.log('📝 Updating existing mapping...', { mappingId: selectedQuestion.mapping.id })
        const { data, error } = await supabase
          .from('pwn_mappings')
          .update({
            excel_cell: mappingForm.excel_cell,
            excel_sheet: mappingForm.excel_sheet,
            mapping_type: mappingForm.mapping_type,
            notes: mappingForm.notes,
            updated_at: new Date().toISOString()
          })
          .eq('id', selectedQuestion.mapping.id)
          .select()

        if (error) {
          console.error('❌ Update error:', error)
          throw error
        }
        
        console.log('📊 Update response:', JSON.stringify(data, null, 2))
        
        // If update returned no rows, the mapping doesn't exist - insert instead
        if (!data || data.length === 0) {
          console.log('⚠️  Update returned 0 rows - mapping doesn\'t exist, inserting instead...')
          const { data: insertData, error: insertError } = await supabase
            .from('pwn_mappings')
            .insert({
              question_id: selectedQuestion.id,
              excel_cell: mappingForm.excel_cell,
              excel_sheet: mappingForm.excel_sheet,
              mapping_type: mappingForm.mapping_type,
              notes: mappingForm.notes
            })
            .select()

          if (insertError) {
            console.error('❌ Insert error:', insertError)
            console.error('   Full error:', JSON.stringify(insertError, null, 2))
            throw insertError
          }
          console.log('✅ Mapping inserted:', JSON.stringify(insertData, null, 2))
        } else {
          console.log('✅ Mapping updated:', JSON.stringify(data, null, 2))
          console.log('   Updated mapping ID:', data[0]?.id)
          console.log('   Excel cell:', data[0]?.excel_cell)
        }
      } else {
        // Create new mapping
        console.log('➕ Creating new mapping...')
        const { data, error } = await supabase
          .from('pwn_mappings')
          .insert({
            question_id: selectedQuestion.id,
            excel_cell: mappingForm.excel_cell,
            excel_sheet: mappingForm.excel_sheet,
            mapping_type: mappingForm.mapping_type,
            notes: mappingForm.notes
          })
          .select()

        if (error) {
          console.error('❌ Insert error:', error)
          console.error('   Error details:', JSON.stringify(error, null, 2))
          throw error
        }
        console.log('✅ Mapping created:', data)
      }

      // Update pwn_required flag in questions table
      console.log('🔄 Updating pwn_required flag...')
      const { error: qError } = await supabase
        .from('questions')
        .update({ pwn_required })
        .eq('id', selectedQuestion.id)

      if (qError) {
        console.error('❌ Question update error:', qError)
        throw qError
      }
      console.log('✅ pwn_required updated to:', pwn_required)

      // Refresh data
      await fetchData()
      closeMappingModal()
      console.log('✅ Save complete!')
    } catch (error: any) {
      console.error('❌ Error saving mapping:', error)
      console.error('   Full error:', JSON.stringify(error, null, 2))
      alert(`Failed to save mapping: ${error.message || error.toString()}`)
    }
  }

  const deleteMapping = async (mappingId: string) => {
    if (!confirm('Are you sure you want to remove this mapping?')) return

    try {
      const { error } = await supabase
        .from('pwn_mappings')
        .delete()
        .eq('id', mappingId)

      if (error) throw error

      await fetchData()
    } catch (error) {
      console.error('Error deleting mapping:', error)
      alert('Failed to delete mapping')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading...</div>
      </div>
    )
  }

  const selectedCategoryData = categories.find(c => c.id === selectedCategory)
  const categoryQuestions = questions.filter(q => q.category_id === selectedCategory)
  const categoryMappedCount = categoryQuestions.filter(q => q.mapping).length
  const categoryTotalCount = categoryQuestions.filter(q => q.pwn_required !== false).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">PWN Mapping</h1>
          <p className="text-white/80 mt-1">Map questions to Excel cells for wealth analysis calculations</p>
        </div>
        {selectedCategory && (
        <div className="px-4 py-2 bg-gold/20 border border-gold/30 rounded-lg">
          <span className="text-sm font-semibold text-gold">
              {categoryMappedCount} / {categoryTotalCount} mapped
          </span>
        </div>
        )}
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Categories Sidebar */}
        <div className="col-span-12 lg:col-span-3">
          <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-4">
            <h3 className="font-semibold text-white mb-4">Categories</h3>
            <div className="space-y-2">
              {categories.map((category) => {
                const catQuestions = questions.filter(q => q.category_id === category.id)
                const mappedCount = catQuestions.filter(q => q.mapping).length
                const totalCount = catQuestions.filter(q => q.pwn_required !== false).length
                
                return (
          <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                      selectedCategory === category.id
                        ? 'bg-navy text-white'
                        : 'hover:bg-white/10'
            }`}
          >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center">
                        <span className="text-xl mr-2">{category.icon}</span>
                        <span className="font-medium text-sm">{category.display_name}</span>
                      </span>
                      <div className="flex flex-col items-end">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          selectedCategory === category.id
                            ? 'bg-white/20 text-white'
                            : 'bg-white/10 text-white/80'
                        }`}>
                          {totalCount}
                        </span>
                        {mappedCount > 0 && (
                          <span className="text-xs text-gold mt-1">
                            {mappedCount} mapped
                          </span>
                        )}
                      </div>
              </div>
            </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="col-span-12 lg:col-span-9">
          {selectedCategory && selectedCategoryData ? (
            <>
              {/* Category Header */}
              <div className="bg-gradient-to-r from-gold/20 to-gold/10 backdrop-blur-sm rounded-xl border border-gold/30 p-6 mb-6">
                <div className="flex items-center space-x-4">
                  <div className="text-4xl">{selectedCategoryData.icon}</div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-white">
                      {selectedCategoryData.display_name}
                    </h2>
                    <p className="text-gold mt-1">
                      {categoryTotalCount} question{categoryTotalCount !== 1 ? 's' : ''} • {categoryMappedCount} mapped
                    </p>
                  </div>
        </div>
      </div>

      {/* Search Bar */}
              <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-4 mb-6">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
                    placeholder="Search questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-navy/50 border border-white/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent"
            />
          </div>
              </div>

      {/* Questions Table */}
              <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-navy-darker border-b-2 border-gold/40">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                  Question
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                  Excel Cell
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                  Sheet
                </th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gold-light uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
                    <tbody className="divide-y divide-white/10">
              {filteredQuestions.map((question, index) => (
                <tr 
                  key={question.id} 
                  className={`transition-colors ${
                    index % 2 === 0 ? 'bg-navy-dark/40' : 'bg-navy/40'
                          } hover:bg-gold/20 border-b border-white/5`}
                >
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-white font-semibold text-base">{question.question_text}</span>
                      <span className="text-xs text-gray-400 mt-1 font-mono">{question.question_key}</span>
                      <div className="flex items-center space-x-2 mt-2 flex-wrap">
                        {question.pwn_required === true && (
                          <span className="px-2 py-1 text-xs bg-green-500/30 text-green-300 rounded font-semibold border border-green-500/50">
                            PWN Required
                          </span>
                        )}
                        {question.pwn_required === false && (
                          <span className="px-2 py-1 text-xs bg-blue-500/30 text-blue-300 rounded font-semibold border border-blue-500/50">
                            No PWN
                          </span>
                        )}
                        {question.is_extra_question && (
                          <span className="px-2 py-1 text-xs bg-gold/30 text-gold-light rounded font-semibold border border-gold/50">
                            Cashflow
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-300 font-medium">{question.input_type}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {question.mapping ? (
                      <span className="px-3 py-1 text-sm font-mono font-bold bg-gold/20 text-gold border border-gold/40 rounded">
                        {question.mapping.excel_cell}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400 italic">Not mapped</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {question.mapping ? (
                      <span className="text-sm text-gray-300 font-medium">{question.mapping.excel_sheet}</span>
                    ) : (
                      <span className="text-sm text-gray-500">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => openMappingModal(question)}
                        className="p-2 bg-gold/20 hover:bg-gold/30 border border-gold/40 rounded-lg transition-colors"
                        title={question.mapping ? 'Edit mapping' : 'Add mapping'}
                      >
                        <PencilIcon className="h-5 w-5 text-gold" />
                      </button>
                      {question.mapping && (
                        <button
                          onClick={() => deleteMapping(question.mapping!.id)}
                          className="p-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 rounded-lg transition-colors"
                          title="Remove mapping"
                        >
                          <XMarkIcon className="h-5 w-5 text-red-400" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredQuestions.length === 0 && (
          <div className="text-center py-16 bg-navy-dark/60">
            <div className="text-gray-300 text-lg font-semibold">No questions found</div>
                    <p className="text-gray-400 text-sm mt-2">
                      {searchQuery ? 'Try adjusting your search' : 'No questions in this category'}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-12 text-center">
              <p className="text-white/70">Please select a category to view questions</p>
          </div>
        )}
        </div>
      </div>

      {/* Mapping Modal */}
      {showMappingModal && selectedQuestion && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-navy-dark border border-gold/30 rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="p-4 border-b border-gold/20 bg-navy-darker">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-white">Map to Excel Cell</h2>
                  <p className="text-white/70 text-sm mt-1 line-clamp-2">{selectedQuestion.question_text}</p>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className="text-xs text-gold">{selectedQuestion.category_icon} {selectedQuestion.category_name}</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowMappingModal(false)}
                  className="ml-2 p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Excel Cell */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Excel Cell *
                </label>
                <input
                  type="text"
                  placeholder="B15"
                  value={mappingForm.excel_cell}
                  onChange={(e) => setMappingForm({ ...mappingForm, excel_cell: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold font-mono text-sm"
                />
                <p className="text-xs text-white/50 mt-1">e.g., B15, C20</p>
              </div>

              {/* Excel Sheet */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Excel Sheet *
                </label>
                <select
                  value={mappingForm.excel_sheet}
                  onChange={(e) => setMappingForm({ ...mappingForm, excel_sheet: e.target.value })}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-gold text-sm"
                >
                  {PWN_SHEETS.map((sheet) => (
                    <option key={sheet} value={sheet} className="bg-navy">
                      {sheet}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-white/50 mt-1">PWN 1.2 Template Sheet</p>
              </div>

              {/* Mapping Type */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Mapping Type
                </label>
                <select
                  value={mappingForm.mapping_type}
                  onChange={(e) => setMappingForm({ ...mappingForm, mapping_type: e.target.value })}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-gold text-sm"
                >
                  <option value="direct" className="bg-navy">Direct Value</option>
                  <option value="calculated" className="bg-navy">Calculated</option>
                  <option value="reference" className="bg-navy">Reference</option>
                </select>
                <p className="text-xs text-white/50 mt-1">
                  How the value is used in Excel
                </p>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  placeholder="Add notes..."
                  value={mappingForm.notes}
                  onChange={(e) => setMappingForm({ ...mappingForm, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold resize-none text-sm"
                />
              </div>

              {/* PWN Required Checkbox */}
              <div className="border-t border-white/10 pt-3">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pwn_required}
                    onChange={(e) => setPwn_required(e.target.checked)}
                    className="w-4 h-4 rounded border-white/30 text-gold focus:ring-gold cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-white">
                    Required for PWN Calculation
                  </span>
                </label>
                <p className="text-xs text-white/50 mt-2 ml-7">
                  Uncheck for descriptive questions (e.g., names, descriptions)
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-gold/20 bg-navy-darker flex justify-end space-x-2">
              <button
                onClick={closeMappingModal}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-sm rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveMapping}
                className="px-4 py-2 bg-gradient-to-r from-gold to-gold-light hover:from-gold-dark hover:to-gold text-navy-darker text-sm font-semibold rounded-lg transition-all flex items-center space-x-1.5"
              >
                <CheckIcon className="h-4 w-4" />
                <span>Save</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
