import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import multer from "multer";

const db = new Database("tatchi.db");

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    image_url TEXT,
    parent_id INTEGER,
    FOREIGN KEY (parent_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image_url TEXT,
    category_id INTEGER,
    is_out_of_stock INTEGER DEFAULT 0,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS notification_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    contact_info TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  );
`);

// Ensure image_url column exists in categories
try {
  db.prepare("ALTER TABLE categories ADD COLUMN image_url TEXT").run();
} catch (e) {
  // Column already exists or other error
}

// Seed initial categories if empty
const categoryCount = db.prepare("SELECT COUNT(*) as count FROM categories").get() as { count: number };
if (categoryCount.count === 0) {
  const categories = [
    { name: "جوالات", sub: ["سامسونج", "ايفون", "ردمي", "موترلا"] },
    { name: "غلافات الجوال", sub: ["غلافات سامسونج", "غلافات ايفون", "غلافات ردمي", "غلافات موترلا"] },
    { name: "إلكترونيات", sub: ["خوازن", "سماعات", "مكبرات صوت", "الكترونيات اخرى"] },
    { name: "كهربائيات", sub: ["شواحن", "توصيلات"] }
  ];

  for (const cat of categories) {
    const result = db.prepare("INSERT INTO categories (name) VALUES (?)").run(cat.name);
    const parentId = result.lastInsertRowid;
    for (const sub of cat.sub) {
      db.prepare("INSERT INTO categories (name, parent_id) VALUES (?, ?)").run(sub, parentId);
    }
  }
}

// Seed admin user if empty
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  db.prepare("INSERT INTO users (username, password) VALUES (?, ?)").run("admin", "admin123");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use("/uploads", express.static(uploadsDir));

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/upload", (req, res, next) => {
    console.log("Upload request received. Content-Type:", req.headers['content-type']);
    upload.single("image")(req, res, async (err) => {
      if (err) {
        console.error("Multer error during upload:", err);
        return res.status(500).json({ success: false, message: `Multer error: ${err.message}` });
      }
      
      if (!req.file) {
        console.warn("No file found in the request body");
        return res.status(400).json({ success: false, message: "No file uploaded. Make sure the field name is 'image'" });
      }

      console.log("File received successfully:", req.file.originalname, "Size:", req.file.size);
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const filename = uniqueSuffix + path.extname(req.file.originalname);
      const filepath = path.join(uploadsDir, filename);

      try {
        await fs.promises.writeFile(filepath, req.file.buffer);
        console.log("File saved successfully to:", filepath);
        res.json({ success: true, imageUrl: `/uploads/${filename}` });
      } catch (writeErr: any) {
        console.error("Error writing file to disk:", writeErr);
        res.status(500).json({ success: false, message: `File system error: ${writeErr.message}` });
      }
    });
  });

  app.get("/api/categories", (req, res) => {
    const categories = db.prepare(`
      SELECT c1.id, c1.name, c1.image_url,
             (SELECT json_group_array(json_object('id', id, 'name', name, 'image_url', image_url)) 
              FROM categories c2 WHERE c2.parent_id = c1.id) as subcategories
      FROM categories c1 
      WHERE c1.parent_id IS NULL
    `).all();
    
    res.json(categories.map((c: any) => ({
      ...c,
      subcategories: JSON.parse(c.subcategories)
    })));
  });

  app.post("/api/categories", (req, res) => {
    const { name, image_url, parent_id } = req.body;
    const result = db.prepare("INSERT INTO categories (name, image_url, parent_id) VALUES (?, ?, ?)")
      .run(name, image_url, parent_id || null);
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/categories/:id", (req, res) => {
    const { id } = req.params;
    const { name, image_url, parent_id } = req.body;
    db.prepare("UPDATE categories SET name = ?, image_url = ?, parent_id = ? WHERE id = ?")
      .run(name, image_url, parent_id || null, id);
    res.json({ success: true });
  });

  app.delete("/api/categories/:id", (req, res) => {
    const { id } = req.params;
    // Also delete or reassign subcategories/products? 
    // For now just simple delete.
    db.prepare("DELETE FROM categories WHERE id = ? OR parent_id = ?").run(id, id);
    res.json({ success: true });
  });

  app.get("/api/products", (req, res) => {
    const { categoryId } = req.query;
    let query = "SELECT * FROM products";
    const params = [];
    if (categoryId) {
      // Check if it's a parent category
      const subcategories = db.prepare("SELECT id FROM categories WHERE parent_id = ?").all(categoryId) as { id: number }[];
      if (subcategories.length > 0) {
        const ids = [categoryId, ...subcategories.map(s => s.id)];
        query += ` WHERE category_id IN (${ids.map(() => "?").join(",")})`;
        params.push(...ids);
      } else {
        query += " WHERE category_id = ?";
        params.push(categoryId);
      }
    }
    const products = db.prepare(query).all(...params);
    res.json(products);
  });

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password);
    if (user) {
      res.json({ success: true, user: { id: user.id, username: user.username } });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  app.post("/api/products", (req, res) => {
    const { name, description, price, image_url, category_id, is_out_of_stock } = req.body;
    const result = db.prepare("INSERT INTO products (name, description, price, image_url, category_id, is_out_of_stock) VALUES (?, ?, ?, ?, ?, ?)")
      .run(name, description, price, image_url, category_id, is_out_of_stock || 0);
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { name, description, price, image_url, category_id, is_out_of_stock } = req.body;
    db.prepare("UPDATE products SET name = ?, description = ?, price = ?, image_url = ?, category_id = ?, is_out_of_stock = ? WHERE id = ?")
      .run(name, description, price, image_url, category_id, is_out_of_stock, id);
    res.json({ success: true });
  });

  app.post("/api/notifications/request", (req, res) => {
    const { productId, contactInfo } = req.body;
    db.prepare("INSERT INTO notification_requests (product_id, contact_info) VALUES (?, ?)")
      .run(productId, contactInfo);
    res.json({ success: true });
  });

  app.get("/api/notifications/requests/:productId", (req, res) => {
    const { productId } = req.params;
    const requests = db.prepare("SELECT * FROM notification_requests WHERE product_id = ?").all(productId);
    res.json(requests);
  });

  app.delete("/api/notifications/requests/:productId", (req, res) => {
    const { productId } = req.params;
    db.prepare("DELETE FROM notification_requests WHERE product_id = ?").run(productId);
    res.json({ success: true });
  });

  app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM products WHERE id = ?").run(id);
    res.json({ success: true });
  });

  // Catch-all for API routes
  app.all("/api/*", (req, res) => {
    res.status(404).json({ success: false, message: `API route not found: ${req.method} ${req.url}` });
  });

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global Error Handler:", err);
    res.status(500).json({ success: false, message: "Internal Server Error", error: err.message });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
