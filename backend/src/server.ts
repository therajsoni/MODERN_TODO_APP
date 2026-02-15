import express, { Request, Response } from 'express';
import cors from 'cors';
import NodeCache from 'node-cache';
import multer from 'multer';
import dotenv from 'dotenv';
import { TodoService } from './services/todoService';
import { S3Service } from './services/s3Service';
import './db/setup';

dotenv.config();

const app = express();
const todoService = new TodoService();
const s3Service = new S3Service();
const cache = new NodeCache({ 
  stdTTL: parseInt(process.env.CACHE_TTL || '300'),
  checkperiod: 60
});

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

app.use(cors({
origin : "*"
}));
app.use(express.json());


const PORT = process.env.PORT || 5000;

// Cache keys
const CACHE_KEYS = {
  ALL_TODOS: 'all_todos',
  TODO: (id: number) => `todo_${id}`
};

// Routes
// Get all todos (with caching)
app.get('/api/todos', async (req: Request, res: Response) => {
  try {
    // Check cache first
    const cachedTodos = cache.get(CACHE_KEYS.ALL_TODOS);
    
    if (cachedTodos) {
      console.log('📦 Serving from cache');
      res.setHeader('X-Cache', 'HIT');
      return res.json(cachedTodos);
    }

    // If not in cache, fetch from MariaDB
    console.log('🔍 Fetching from MariaDB');
    const todos = await todoService.getAllTodos();
    
    // Store in cache
    cache.set(CACHE_KEYS.ALL_TODOS, todos);
    res.setHeader('X-Cache', 'MISS');
    
    res.json(todos);
  } catch (error) {
    console.error('Error fetching todos:', error);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

// Get single todo
app.get('/api/todos/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    
    // Check cache
    const cachedTodo = cache.get(CACHE_KEYS.TODO(id));
    if (cachedTodo) {
      return res.json(cachedTodo);
    }

    const todo = await todoService.getTodoById(id);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    cache.set(CACHE_KEYS.TODO(id), todo);
    res.json(todo);
  } catch (error) {
    console.error('Error fetching todo:', error);
    res.status(500).json({ error: 'Failed to fetch todo' });
  }
});

// Create todo with image
app.post('/api/todos', upload.single('image'), async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    // Create todo in database
    const todoId = await todoService.createTodo(title, description);

    // Upload image to S3 if provided
    if (req.file) {
      const { url, key } = await s3Service.uploadImage(req.file, todoId);
      await todoService.addImageToTodo(todoId, url, key);
    }

    // Get the complete todo with images
    const newTodo = await todoService.getTodoById(todoId);

    // Invalidate cache
    cache.del(CACHE_KEYS.ALL_TODOS);
    
    res.status(201).json(newTodo);
  } catch (error) {
console.log(error);
      	  console.error('Error creating todo:', error);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// Add image to existing todo
app.post('/api/todos/:id/images', upload.single('image'), async (req: Request, res: Response) => {
  try {
    const todoId = Number(req.params.id);
    
    if (!req.file) {
      return res.status(400).json({ error: 'Image is required' });
    }

    const todo = await todoService.getTodoById(todoId);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const { url, key } = await s3Service.uploadImage(req.file, todoId);
    await todoService.addImageToTodo(todoId, url, key);

    // Invalidate cache
    cache.del(CACHE_KEYS.ALL_TODOS);
    cache.del(CACHE_KEYS.TODO(todoId));

    res.json({ message: 'Image added successfully', url });
  } catch (error) {
    console.error('Error adding image:', error);
    res.status(500).json({ error: 'Failed to add image' });
  }
});

// Update todo
app.put('/api/todos/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { title, description, completed } = req.body;

    const updated = await todoService.updateTodo(id, { title, description, completed });

    if (!updated) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    // Invalidate cache
    cache.del(CACHE_KEYS.ALL_TODOS);
    cache.del(CACHE_KEYS.TODO(id));

    const updatedTodo = await todoService.getTodoById(id);
    res.json(updatedTodo);
  } catch (error) {
    console.error('Error updating todo:', error);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

// Delete todo
app.delete('/api/todos/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    
    // Get images to delete from S3
    const images = await todoService.getImagesByTodoId(id);
    
    // Delete images from S3
    await Promise.all(images.map(img => s3Service.deleteImage(img.image_key)));

    // Delete todo from database
    const deleted = await todoService.deleteTodo(id);

    if (!deleted) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    // Invalidate cache
    cache.del(CACHE_KEYS.ALL_TODOS);
    cache.del(CACHE_KEYS.TODO(id));
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting todo:', error);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

// Delete image
app.delete('/api/todos/:todoId/images/:imageId', async (req: Request, res: Response) => {
  try {
    const { todoId, imageId } = req.params;
    
    // Get image details
    const images = await todoService.getImagesByTodoId(Number(todoId));
    const image = images.find(img => img.id === Number(imageId));

    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Delete from S3
    await s3Service.deleteImage(image.image_key);

    // Delete from database
    await todoService.deleteImage(Number(imageId));

    // Invalidate cache
    cache.del(CACHE_KEYS.ALL_TODOS);
    cache.del(CACHE_KEYS.TODO(Number(todoId)));

    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({ error: 'Failed to delete image' });
  }
});

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📦 Cache TTL: ${process.env.CACHE_TTL || 300} seconds`);
  console.log(`🗄️  Database: MariaDB`);
  console.log(`☁️  Storage: AWS S3`);
});
