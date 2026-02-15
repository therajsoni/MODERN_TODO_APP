import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface Todo {
  id: number;
  title: string;
  description?: string;
  image_url?: string;
  completed: boolean;
  created_at: string;
  images?: {
    url: string;
    key: string;
  }[];
}

function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cacheInfo, setCacheInfo] = useState<string>('');
  const apiURL = import.meta.env.VITE_BACKEND_URL;
  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/api/todos`);
      setTodos(response.data);
      
      if (response.headers['x-cache'] === 'HIT') {
        setCacheInfo('📦 Loaded from cache');
      } else {
        setCacheInfo('🔍 Loaded from database');
      }
      
      setTimeout(() => setCacheInfo(''), 3000);
    } catch (error) {
      console.error('Error fetching todos:', error);
      setError('Failed to load todos. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const addTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.title.trim()) return;

    try {
      setUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append('title', newTodo.title);
      formData.append('description', newTodo.description || '');
      if (selectedImage) {
        formData.append('image', selectedImage);
      }

      const response = await axios.post(`${import.meta.env.VITE_BACKEND_URL}/api/todos`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setTodos([response.data, ...todos]);
      setNewTodo({ title: '', description: '' });
      setSelectedImage(null);
      setImagePreview(null);
    } catch (error) {
      console.error('Error adding todo:', error);
      setError('Failed to add todo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const toggleTodo = async (id: number, completed: boolean) => {
    try {
      setError(null);
      await axios.put(`${import.meta.env.VITE_BACKEND_URL}/api/todos/${id}`, {
        completed: !completed
      });
      setTodos(todos.map(todo => 
        todo.id === id ? { ...todo, completed: !completed } : todo
      ));
    } catch (error) {
      console.error('Error toggling todo:', error);
      setError('Failed to update todo. Please try again.');
    }
  };

  const deleteTodo = async (id: number) => {
    try {
      setError(null);
      await axios.delete(`${import.meta.env.VITE_BACKEND_URL}/api/todos/${id}`);
      setTodos(todos.filter(todo => todo.id !== id));
    } catch (error) {
      console.error('Error deleting todo:', error);
      setError('Failed to delete todo. Please try again.');
    }
  };

  const deleteImage = async (todoId: number, imageId: number) => {
    try {
      setError(null);
      await axios.delete(`${import.meta.env.VITE_BACKEND_URL}/api/todos/${todoId}/images/${imageId}`);
      // Refresh todos to get updated list
      fetchTodos();
    } catch (error) {
      console.error('Error deleting image:', error);
      setError('Failed to delete image. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-6">
            <h1 className="text-3xl font-bold text-white text-center">
              Todo App with S3 Images
            </h1>
            <div className="flex justify-center gap-4 mt-2 text-indigo-100 text-sm">
              <span>📦 Node.js + TypeScript + NodeCache</span>
              <span>•</span>
              <span>🗄️ MariaDB</span>
              <span>•</span>
              <span>☁️ S3 Storage</span>
              <span>•</span>
              <span>⚛️ React + TypeScript</span>
            </div>
          </div>

          {/* Cache Info */}
          {cacheInfo && (
            <div className="bg-green-50 border-l-4 border-green-500 p-4">
              <p className="text-green-700 text-sm">{cacheInfo}</p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <div className="p-6">
            {/* Add Todo Form */}
            <form onSubmit={addTodo} className="mb-8 space-y-4">
              <div>
                <input
                  type="text"
                  value={newTodo.title}
                  onChange={(e) => setNewTodo({ ...newTodo, title: e.target.value })}
                  placeholder="Todo title..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  disabled={uploading}
                />
              </div>
              
              <div>
                <textarea
                  value={newTodo.description}
                  onChange={(e) => setNewTodo({ ...newTodo, description: e.target.value })}
                  placeholder="Description (optional)..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  disabled={uploading}
                />
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex-1">
                  <div className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer text-center border-2 border-dashed border-gray-300">
                    {selectedImage ? 'Change Image' : 'Select Image (Optional)'}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>

                <button
                  type="submit"
                  disabled={uploading || !newTodo.title.trim()}
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 whitespace-nowrap"
                >
                  {uploading ? 'Uploading...' : 'Add Todo'}
                </button>
              </div>

              {/* Image Preview */}
              {imagePreview && (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="h-20 w-20 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setImagePreview(null);
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
            </form>

            {/* Todo List */}
            {loading ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent"></div>
                <p className="text-gray-600 mt-2">Loading todos...</p>
              </div>
            ) : (
              <>
                {todos.length === 0 ? (
                  <div className="text-center py-8">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p className="text-gray-500 mt-2">No todos yet. Add one above!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {todos.map(todo => (
                      <div
                        key={todo.id}
                        className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                      >
                        {/* Todo Images */}
                        {todo.images && todo.images.length > 0 && (
                          <div className="relative h-48 bg-gray-100">
                            <img
                              src={todo.images[0].url}
                              alt={todo.title}
                              className="w-full h-full object-cover"
                            />
                            {todo.images.length > 1 && (
                              <div className="absolute bottom-2 right-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
                                +{todo.images.length - 1} more
                              </div>
                            )}
                          </div>
                        )}

                        <div className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                              <button
                                onClick={() => toggleTodo(todo.id, todo.completed)}
                                className={`mt-1 flex-shrink-0 w-5 h-5 rounded-full border-2 ${
                                  todo.completed 
                                    ? 'bg-green-500 border-green-500' 
                                    : 'border-gray-400 hover:border-indigo-500'
                                }`}
                              >
                                {todo.completed && (
                                  <svg className="w-4 h-4 text-white mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </button>
                              <div className="flex-1">
                                <h3 className={`font-medium ${todo.completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                                  {todo.title}
                                </h3>
                                {todo.description && (
                                  <p className={`text-sm mt-1 ${todo.completed ? 'text-gray-400' : 'text-gray-600'}`}>
                                    {todo.description}
                                  </p>
                                )}
                                <p className="text-xs text-gray-400 mt-2">
                                  {new Date(todo.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => deleteTodo(todo.id)}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
            <p className="text-sm text-gray-600 text-center">
              Total: {todos.length} {todos.length === 1 ? 'todo' : 'todos'} | 
              Completed: {todos.filter(t => t.completed).length} |
              With Images: {todos.filter(t => t.images && t.images.length > 0).length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
