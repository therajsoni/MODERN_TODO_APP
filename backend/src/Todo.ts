export interface Todo {
  id: number;
  title: string;
  description?: string;
  image_url?: string;
  image_key?: string;
  completed: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface TodoWithImages extends Todo {
  images?: {
    url: string;
    key: string;
  }[];
}

export interface TodoImage {
  id: number;
  todo_id: number;
  image_url: string;
  image_key: string;
  uploaded_at: Date;
}
