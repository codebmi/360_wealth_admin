'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Plus, Edit, Trash2, Eye, Search, Filter, ChevronDown, ChevronUp, Save, X, Lock, Construction } from 'lucide-react'

interface Category {
  id: string
  name: string
  display_name: string
  icon: string
  order_index: number
  is_active: boolean
  allows_multiple: boolean
}

interface Question {
  id: string
  category_id: string
  question_key: string
  question_text: string
  description: string | null
  input_type: string
  is_required: boolean
  is_extra_question: boolean
  order_index: number
  validation_rules: any
  conditions: any
  placeholder: string | null
  default_value: string | null
  is_active: boolean
}

const INPUT_TYPES = [
  { value: 'text', label: 'Text Input' },
  { value: 'currency', label: 'Currency (€)' },
  { value: 'number', label: 'Number' },
  { value: 'year_range', label: 'Year Range' },
  { value: 'percentage_or_amount', label: 'Percentage or Amount' },
  { value: 'recurring_amount', label: 'Recurring Amount' },
  { value: 'select', label: 'Dropdown Select' },
]

export default function QuestionsPage() {
  const supabase = createClient()
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [allQuestions, setAllQuestions] = useState<Question[]>([]) // All questions for counting
  const [questions, setQuestions] = useState<Question[]>([]) // Questions for selected category
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)
  const [showQuestionForm, setShowQuestionForm] = useState(false)
  const [formData, setFormData] = useState<Partial<Question>>({
    question_text: '',
    description: '',
    input_type: 'text',
    is_required: false,
    is_extra_question: false,
    placeholder: '',
    default_value: '',
    is_active: true,
    validation_rules: {},
    conditions: {},
  })
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [unlockAttempts, setUnlockAttempts] = useState(0)

  useEffect(() => {
    fetchCategories()
    fetchAllQuestions()
  }, [])

  useEffect(() => {
    if (selectedCategory) {
      // Filter questions from allQuestions for the selected category
      const categoryQuestions = allQuestions
        .filter(q => q.category_id === selectedCategory.id)
        .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
      setQuestions(categoryQuestions)
    }
  }, [selectedCategory, allQuestions])

  const fetchCategories = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('order_index', { ascending: true })

      if (error) throw error
      setCategories(data || [])
      if (data && data.length > 0) {
        setSelectedCategory(data[0])
      }
    } catch (error: any) {
      console.error('Error fetching categories:', error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchAllQuestions = async () => {
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .order('order_index', { ascending: true })

      if (error) throw error
      setAllQuestions(data || [])
    } catch (error: any) {
      console.error('Error fetching all questions:', error.message)
    }
  }

  const fetchQuestions = async (categoryId: string) => {
    // This function is kept for compatibility but now just filters from allQuestions
    const categoryQuestions = allQuestions
      .filter(q => q.category_id === categoryId)
      .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
    setQuestions(categoryQuestions)
  }

  const handleCreateQuestion = () => {
    setEditingQuestion(null)
    setFormData({
      question_text: '',
      description: '',
      input_type: 'text',
      is_required: false,
      is_extra_question: false,
      placeholder: '',
      default_value: '',
      is_active: true,
      validation_rules: {},
      conditions: {},
      category_id: selectedCategory?.id,
      order_index: questions.length + 1,
    })
    setShowQuestionForm(true)
  }

  const handleEditQuestion = (question: Question) => {
    setEditingQuestion(question)
    setFormData(question)
    setShowQuestionForm(true)
  }

  const handleSaveQuestion = async () => {
    if (!formData.question_text || !selectedCategory) {
      alert('Please fill in required fields')
      return
    }

    try {
      // Generate question_key from question_text if not editing
      const questionKey = editingQuestion?.question_key || 
        `${selectedCategory.name}_${formData.question_text.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 30)}`

      const questionData = {
        ...formData,
        question_key: questionKey,
        category_id: selectedCategory.id,
      }

      if (editingQuestion) {
        // Update existing question
        const { error } = await supabase
          .from('questions')
          .update(questionData)
          .eq('id', editingQuestion.id)

        if (error) throw error
      } else {
        // Create new question
        const { error } = await supabase
          .from('questions')
          .insert([questionData])

        if (error) throw error
      }

      alert(`Question ${editingQuestion ? 'updated' : 'created'} successfully`)
      setShowQuestionForm(false)
      // Refresh all questions to update counts
      await fetchAllQuestions()
      // Questions for selected category will update automatically via useEffect
    } catch (error: any) {
      alert(`Error saving question: ${error.message}`)
    }
  }

  const handleDeleteQuestion = async (questionId: string) => {
    if (!confirm('Are you sure you want to delete this question?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('questions')
        .delete()
        .eq('id', questionId)

      if (error) throw error

      alert('Question deleted successfully')
      // Refresh all questions to update counts
      await fetchAllQuestions()
      // Questions for selected category will update automatically via useEffect
    } catch (error: any) {
      alert(`Error deleting question: ${error.message}`)
    }
  }

  const filteredQuestions = questions.filter(q =>
    q.question_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (q.description && q.description.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 relative min-h-screen">
      {/* Blurred background content when locked - visible but blurred */}
      <div className={!isUnlocked ? 'blur-[1px] opacity-90 pointer-events-none select-none' : ''}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Questions Builder</h1>
          <p className="text-white/80 mt-1">Manage questionnaire flow and categories</p>
        </div>
        {selectedCategory && isUnlocked && (
          <button
            onClick={handleCreateQuestion}
            className="flex items-center px-4 py-2 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors font-semibold"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Question
          </button>
        )}
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Categories Sidebar */}
        <div className="col-span-12 lg:col-span-3">
          <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-4">
            <h3 className="font-semibold text-white mb-4">Categories</h3>
            <div className="space-y-2">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                    selectedCategory?.id === category.id
                      ? 'bg-navy text-white'
                      : 'hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center">
                      <span className="text-xl mr-2">{category.icon}</span>
                      <span className="font-medium text-sm">{category.display_name}</span>
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      selectedCategory?.id === category.id
                        ? 'bg-white/20 text-white'
                        : 'bg-white/10 text-white/80'
                    }`}>
                      {allQuestions.filter(q => q.category_id === category.id).length}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Questions List */}
        <div className="col-span-12 lg:col-span-9">
          {selectedCategory && (
            <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">
                  {selectedCategory.icon} {selectedCategory.display_name}
                </h2>
                <span className="text-sm text-white/80">
                  {filteredQuestions.length} questions
                </span>
              </div>

              {/* Search */}
              <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search questions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent"
                />
              </div>

              {/* Questions */}
              <div className="space-y-4">
                {filteredQuestions.map((question, index) => (
                  <div
                    key={question.id}
                    className="border border-white/10 rounded-lg p-4 hover:border-navy transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-sm font-semibold text-white/70">
                            Q{index + 1}
                          </span>
                          {question.is_required && (
                            <span className="px-2 py-0.5 bg-red-500/20 text-red-300 border border-red-500/30 text-xs rounded-full font-medium">
                              Required
                            </span>
                          )}
                          {question.is_extra_question && (
                            <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs rounded-full font-medium">
                              Cashflow
                            </span>
                          )}
                          {!question.is_active && (
                            <span className="px-2 py-0.5 bg-white/10 text-gray-700 text-xs rounded-full font-medium">
                              Inactive
                            </span>
                          )}
                        </div>
                        <h4 className="font-semibold text-white mb-1">
                          {question.question_text}
                        </h4>
                        {question.description && (
                          <p className="text-sm text-white/80 mb-2">{question.description}</p>
                        )}
                        <div className="flex items-center space-x-4 text-xs text-white/70">
                          <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded">
                            {INPUT_TYPES.find(t => t.value === question.input_type)?.label || question.input_type}
                          </span>
                          <span>Key: {question.question_key}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => handleEditQuestion(question)}
                          className="p-2 text-gold hover:bg-gold/20 rounded-lg transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(question.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredQuestions.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-white/70">
                    {searchTerm ? 'No questions match your search' : 'No questions yet for this category'}
                  </p>
                  <button
                    onClick={handleCreateQuestion}
                    className="mt-4 text-navy hover:text-navy-dark font-medium"
                  >
                    + Add your first question
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Question Form Modal */}
      {showQuestionForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-navy-dark border border-gold/30 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col" style={{maxHeight: '90vh'}}>
            {/* Modal Header */}
            <div className="p-4 border-b border-gold/20 bg-navy-darker flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingQuestion ? 'Edit Question' : 'Create Question'}
              </h3>
              <button
                onClick={() => setShowQuestionForm(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Question Text */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Question Text *
                </label>
                <input
                  type="text"
                  value={formData.question_text || ''}
                  onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
                  placeholder="What is the description?"
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 rounded-lg focus:ring-2 focus:ring-gold text-sm"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Description (Help Text)
                </label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Additional context..."
                  rows={2}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 rounded-lg focus:ring-2 focus:ring-gold resize-none text-sm"
                />
              </div>

              {/* Input Type */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Input Type *
                </label>
                <select
                  value={formData.input_type || 'text'}
                  onChange={(e) => setFormData({ ...formData, input_type: e.target.value })}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white rounded-lg focus:ring-2 focus:ring-gold text-sm"
                >
                  {INPUT_TYPES.map((type) => (
                    <option key={type.value} value={type.value} className="bg-navy">
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Placeholder */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  Placeholder
                </label>
                <input
                  type="text"
                  value={formData.placeholder || ''}
                  onChange={(e) => setFormData({ ...formData, placeholder: e.target.value })}
                  placeholder="e.g., Hoofdverblijf Amsterdam"
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 rounded-lg focus:ring-2 focus:ring-gold text-sm"
                />
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-2">
                <label className="flex items-center space-x-2 cursor-pointer p-2 rounded-lg hover:bg-white/5">
                  <input
                    type="checkbox"
                    checked={formData.is_required || false}
                    onChange={(e) => setFormData({ ...formData, is_required: e.target.checked })}
                    className="w-4 h-4 text-gold border-white/30 rounded focus:ring-gold"
                  />
                  <span className="text-sm font-medium text-white">Required Field</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer p-2 rounded-lg hover:bg-white/5">
                  <input
                    type="checkbox"
                    checked={formData.is_extra_question || false}
                    onChange={(e) => setFormData({ ...formData, is_extra_question: e.target.checked })}
                    className="w-4 h-4 text-purple-500 border-white/30 rounded focus:ring-purple-500"
                  />
                  <span className="text-sm font-medium text-white">
                    Cashflow Question
                  </span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer p-2 rounded-lg hover:bg-white/5">
                  <input
                    type="checkbox"
                    checked={formData.is_active || true}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-green-500 border-white/30 rounded focus:ring-green-500"
                  />
                  <span className="text-sm font-medium text-white">Active</span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-gold/20 bg-navy-darker flex justify-end space-x-2">
              <button
                onClick={() => setShowQuestionForm(false)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-sm rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveQuestion}
                className="px-4 py-2 bg-gradient-to-r from-gold to-gold-light hover:from-gold-dark hover:to-gold text-navy-darker text-sm font-semibold rounded-lg transition-all flex items-center space-x-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{editingQuestion ? 'Update' : 'Create'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Overlay - Blocks access until unlocked */}
      {!isUnlocked && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-navy-dark/90 border border-gold/30 rounded-xl shadow-2xl max-w-2xl w-full p-8 relative">
            <button
              onClick={() => router.push('/dashboard')}
              className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg"
              title="Close and return to dashboard"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-yellow-500/20 rounded-full mb-6">
                <Construction className="w-10 h-10 text-yellow-400" />
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-4">Questions Builder</h2>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 rounded-full text-sm font-medium mb-6">
                <Lock className="w-4 h-4" />
                Under Development
              </div>
              
              <p className="text-white/80 text-lg mb-6">
                The Questions Builder is currently being developed and will be available soon.
              </p>
              
              <div className="bg-navy/50 border border-white/10 rounded-lg p-6 mb-6">
                <h3 className="text-white font-semibold mb-3">What's Coming:</h3>
                <ul className="space-y-2 text-left text-white/70 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-gold mt-1">•</span>
                    <span>Create and manage questionnaire questions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-gold mt-1">•</span>
                    <span>Organize questions by categories</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-gold mt-1">•</span>
                    <span>Configure input types and validation rules</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-gold mt-1">•</span>
                    <span>Set question dependencies and conditions</span>
                  </li>
                </ul>
              </div>
              
              <div className="bg-navy/30 border border-gold/20 rounded-lg p-4 mb-6">
                <p className="text-white/60 text-xs mb-2">Preview of what's behind:</p>
                <p className="text-white/40 text-xs italic">
                  You can see the Questions Builder interface blurred in the background. 
                  This gives you a glimpse of what's coming!
                </p>
              </div>
              
              <p className="text-white/50 text-sm mb-6">
                We're working hard to bring you this feature. Stay tuned!
              </p>
              
              {/* Secret unlock - Click title 7 times */}
              <div 
                onClick={() => {
                  const newAttempts = unlockAttempts + 1
                  setUnlockAttempts(newAttempts)
                  if (newAttempts >= 7) {
                    setIsUnlocked(true)
                    setUnlockAttempts(0)
                  }
                }}
                className="mt-6 cursor-pointer"
              >
                <p className="text-xs text-white/20 hover:text-white/30 transition-colors">
                  Development Status: In Progress
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

