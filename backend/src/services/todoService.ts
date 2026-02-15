import pool from '../config/database';
import { Todo, TodoWithImages, TodoImage } from '../models/Todo';

export class TodoService {

  async getAllTodos(): Promise<TodoWithImages[]> {
    const conn = await pool.getConnection();
    try {
      const todos = await conn.query(`
        SELECT * FROM todos ORDER BY created_at DESC
      `) as Todo[];

      for (const todo of todos) {
        const images = await conn.query(`
          SELECT image_url as url, image_key as imageKey
          FROM todo_images
          WHERE todo_id = ?
        `, [todo.id]);

        (todo as TodoWithImages).images = images.map((img: any) => ({
          url: img.url,
          key: img.imageKey
        }));
      }

      return todos as TodoWithImages[];
    } finally {
      conn.release();
    }
  }

  async getTodoById(id: number): Promise<TodoWithImages | null> {
    const conn = await pool.getConnection();
    try {
      const rows = await conn.query(`
        SELECT * FROM todos WHERE id = ?
      `, [id]) as Todo[];

      if (rows.length === 0) return null;

      const todo = rows[0] as TodoWithImages;

      const images = await conn.query(`
        SELECT image_url as url, image_key as imageKey
        FROM todo_images
        WHERE todo_id = ?
      `, [id]);

      todo.images = images.map((img: any) => ({
        url: img.url,
        key: img.imageKey
      }));

      return todo;
    } finally {
      conn.release();
    }
  }

  async createTodo(title: string, description?: string): Promise<number> {
    const conn = await pool.getConnection();
    try {
      const result: any = await conn.query(`
        INSERT INTO todos (title, description, completed)
        VALUES (?, ?, false)
      `, [title, description || null]);

      return result.insertId;
    } finally {
      conn.release();
    }
  }

  async addImageToTodo(todoId: number, imageUrl: string, imageKey: string): Promise<void> {
    const conn = await pool.getConnection();
    try {
      await conn.query(`
        INSERT INTO todo_images (todo_id, image_url, image_key)
        VALUES (?, ?, ?)
      `, [todoId, imageUrl, imageKey]);
    } finally {
      conn.release();
    }
  }

  async updateTodo(id: number, updates: Partial<Todo>): Promise<boolean> {
    const conn = await pool.getConnection();
    try {
      const fields: string[] = [];
      const values: any[] = [];

      if (updates.title !== undefined) {
        fields.push('title = ?');
        values.push(updates.title);
      }
      if (updates.description !== undefined) {
        fields.push('description = ?');
        values.push(updates.description);
      }
      if (updates.completed !== undefined) {
        fields.push('completed = ?');
        values.push(updates.completed);
      }

      if (fields.length === 0) return false;

      values.push(id);

      const result: any = await conn.query(`
        UPDATE todos
        SET ${fields.join(', ')}
        WHERE id = ?
      `, values);

      return result.affectedRows > 0;
    } finally {
      conn.release();
    }
  }

  async deleteTodo(id: number): Promise<boolean> {
    const conn = await pool.getConnection();
    try {
      const result: any = await conn.query(
        'DELETE FROM todos WHERE id = ?',
        [id]
      );

      return result.affectedRows > 0;
    } finally {
      conn.release();
    }
  }

  async getImagesByTodoId(todoId: number): Promise<TodoImage[]> {
    const conn = await pool.getConnection();
    try {
      return await conn.query(
        'SELECT * FROM todo_images WHERE todo_id = ?',
        [todoId]
      ) as TodoImage[];
    } finally {
      conn.release();
    }
  }

  async deleteImage(imageId: number): Promise<boolean> {
    const conn = await pool.getConnection();
    try {
      const result: any = await conn.query(
        'DELETE FROM todo_images WHERE id = ?',
        [imageId]
      );

      return result.affectedRows > 0;
    } finally {
      conn.release();
    }
  }
}

