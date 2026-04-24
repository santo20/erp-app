// ============================================
// BACKEND - Express.js Server
// Archivo: backend/src/server.js
// ============================================

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ============================================
// CONFIGURACIÓN
// ============================================

/* setInterval(async () => {
  try {
    await pool.query("SELECT 1");
    console.log("✅ Ping DB OK");
  } catch (err) {
    console.error("❌ Ping DB FAIL:", err.message);
  }
}, 5000); */




// Base de datos
//const pool = new Pool({
//  connectionString: process.env.DATABASE_URL,
//});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('❌ Error inesperado en pool:', err);
});


// Middleware
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.FRONTEND_URL || 'http://localhost:3000'
  ],
  credentials: true,
}));
app.use(express.json());

// ============================================
// MIDDLEWARE DE AUTENTICACIÓN
// ============================================

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user;
    next();
  });
};

// ============================================
// RUTAS DE AUTENTICACIÓN
// ============================================

//console.log("DATABASE_URL:", process.env.DATABASE_URL);

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña requeridos' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, first_name, company_name FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        company_name: user.company_name,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

// Registro
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, first_name, company_name } = req.body;

    if (!email || !password || !company_name) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO users (email, password_hash, first_name, company_name) VALUES ($1, $2, $3, $4) RETURNING id, email, first_name',
      [email, hashedPassword, first_name || 'Usuario', company_name]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        company_name,
      },
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

// ============================================
// RUTAS DE PRODUCTOS (INVENTARIO)
// ============================================

// Obtener todos los productos del usuario
app.get('/api/products', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE user_id = $1 AND is_active = true ORDER BY name',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

// Obtener un producto específico
app.get('/api/products/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener producto' });
  }
});

// Crear nuevo producto
app.post('/api/products', authenticateToken, async (req, res) => {
  try {
    const { name, description, price, cost, stock_quantity, sku, category } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Nombre y precio requeridos' });
    }

    const result = await pool.query(
      `INSERT INTO products (user_id, name, description, price, cost, stock_quantity, sku, category)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [req.user.id, name, description || null, price, cost || null, stock_quantity || 0, sku || null, category || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

// Actualizar producto
app.put('/api/products/:id', authenticateToken, async (req, res) => {
  try {
    const { name, description, price, cost, stock_quantity, category } = req.body;

    const result = await pool.query(
      `UPDATE products 
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           cost = COALESCE($4, cost),
           stock_quantity = COALESCE($5, stock_quantity),
           category = COALESCE($6, category),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [name, description, price, cost, stock_quantity, category, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al actualizar producto' });
  }
});

// Eliminar producto (soft delete)
app.delete('/api/products/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE products SET is_active = false WHERE id = $1 AND user_id = $2 RETURNING *',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({ message: 'Producto eliminado' });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

// ============================================
// RUTAS DE VENTAS
// ============================================

// Crear nueva venta
app.post('/api/sales', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      customer_name,
      customer_phone,
      items, // Array de { product_id, quantity, unit_price }
      discount_percentage,
      payment_method,
      shipping_cost, // NUEVO: costo de envío
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Debe incluir al menos un producto' });
    }

    // Calcular subtotal
    const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
    const discount_amount = (subtotal * (discount_percentage || 0)) / 100;
    const shippingCost = shipping_cost || 0; // Por defecto 0
    const total_amount = subtotal - discount_amount + shippingCost; // CAMBIO: incluir envío en total

    // Crear venta
    const saleResult = await client.query(
      `INSERT INTO sales (user_id, customer_name, customer_phone, subtotal, discount_amount, discount_percentage, total_amount, payment_method, shipping_cost)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [req.user.id, customer_name || 'Sin nombre', customer_phone || null, subtotal, discount_amount, discount_percentage || 0, total_amount, payment_method || 'cash', shippingCost]
    );

    const sale = saleResult.rows[0];

    // Crear items de venta y actualizar stock
    for (const item of items) {
      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, item_total)
         VALUES ($1, $2, $3, $4, $5)`,
        [sale.id, item.product_id, item.quantity, item.unit_price, item.quantity * item.unit_price]
      );

      // Actualizar stock
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );

      // Registrar movimiento de stock
      await client.query(
        `INSERT INTO stock_movements (product_id, type, quantity_change, reason, sale_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [item.product_id, 'sale', -item.quantity, 'Venta registrada', sale.id]
      );
    }

    // Crear transacción de ingresos (SIN ENVÍO - el envío no es ingreso de la empresa)
    const incomeAmount = subtotal - discount_amount; // Sin envío
    await client.query(
      `INSERT INTO transactions (user_id, sale_id, type, amount, description, category)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [req.user.id, sale.id, 'income', incomeAmount, `Venta ${sale.id}`, payment_method || 'cash']
    );

    await client.query('COMMIT');

    // Obtener detalles completos de la venta
    const fullSaleResult = await pool.query(
      `SELECT s.*, json_agg(json_build_object('product_id', si.product_id, 'quantity', si.quantity, 'unit_price', si.unit_price, 'item_total', si.item_total)) as items
       FROM sales s
       LEFT JOIN sale_items si ON s.id = si.sale_id
       WHERE s.id = $1
       GROUP BY s.id`,
      [sale.id]
    );

    res.status(201).json(fullSaleResult.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al crear venta' });
  } finally {
    client.release();
  }
});

// Obtener todas las ventas del usuario
app.get('/api/sales', authenticateToken, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let query = 'SELECT * FROM sales WHERE user_id = $1';
    const params = [req.user.id];

    if (start_date && end_date) {
      query += ' AND DATE(sale_date) BETWEEN $2 AND $3';
      params.push(start_date, end_date);
    }

    query += ' ORDER BY sale_date DESC LIMIT 100';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener ventas' });
  }
});

// Obtener detalles de una venta
app.get('/api/sales/:id', authenticateToken, async (req, res) => {
  try {
    const saleResult = await pool.query(
      `SELECT s.*, json_agg(json_build_object('id', si.id, 'product_id', si.product_id, 'product_name', p.name, 'quantity', si.quantity, 'unit_price', si.unit_price, 'item_total', si.item_total)) as items
       FROM sales s
       LEFT JOIN sale_items si ON s.id = si.sale_id
       LEFT JOIN products p ON si.product_id = p.id
       WHERE s.id = $1 AND s.user_id = $2
       GROUP BY s.id`,
      [req.params.id, req.user.id]
    );

    if (saleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    res.json(saleResult.rows[0]);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener venta' });
  }
});

// ============================================
// RUTAS DE REPORTES Y DASHBOARD
// ============================================

// Dashboard - Resumen del día
app.get('/api/dashboard/daily', authenticateToken, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const revenueResult = await pool.query(
      `SELECT
        COUNT(*) as total_sales,
        COALESCE(SUM(total_amount), 0) as total_revenue,
        COALESCE(AVG(total_amount), 0) as avg_sale,
        COALESCE(SUM(discount_amount), 0) as total_discounts
       FROM sales
       WHERE user_id = $1 AND DATE(sale_date) = $2`,
      [req.user.id, today]
    );

    const stockResult = await pool.query(
      `SELECT
        COUNT(*) as total_products,
        COALESCE(SUM(stock_quantity), 0) as total_stock,
        COUNT(CASE WHEN stock_quantity <= 10 THEN 1 END) as low_stock_items
       FROM products
       WHERE user_id = $1 AND is_active = true`,
      [req.user.id]
    );

    const topProductsResult = await pool.query(
      `SELECT p.id, p.name, SUM(si.quantity) as total_sold
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       JOIN products p ON si.product_id = p.id
       WHERE s.user_id = $1 AND DATE(s.sale_date) = $2
       GROUP BY p.id, p.name
       ORDER BY total_sold DESC
       LIMIT 5`,
      [req.user.id, today]
    );

    res.json({
      revenue: revenueResult.rows[0],
      stock: stockResult.rows[0],
      top_products: topProductsResult.rows,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener dashboard' });
  }
});

// Reportes - Ventas por período
app.get('/api/reports/sales', authenticateToken, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const result = await pool.query(
      `SELECT
        DATE(sale_date) as date,
        COUNT(*) as transactions,
        COALESCE(SUM(total_amount), 0) as revenue,
        COALESCE(SUM(discount_amount), 0) as discounts
       FROM sales
       WHERE user_id = $1 
       AND DATE(sale_date) BETWEEN $2 AND $3
       GROUP BY DATE(sale_date)
       ORDER BY date DESC`,
      [req.user.id, start_date || '2024-01-01', end_date || new Date().toISOString().split('T')[0]]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener reportes' });
  }
});

// Reporte de ingresos
app.get('/api/reports/revenue', authenticateToken, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const result = await pool.query(
      `SELECT
        type,
        category,
        COUNT(*) as count,
        SUM(amount) as total
       FROM transactions
       WHERE user_id = $1
       AND transaction_date BETWEEN $2 AND $3
       GROUP BY type, category
       ORDER BY total DESC`,
      [req.user.id, start_date || '2024-01-01', end_date || new Date().toISOString().split('T')[0]]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener ingresos' });
  }
});

// ============================================
// VERIFICACIÓN DE SALUD
// ============================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ============================================
// RUTAS DE CLIENTES
// ============================================

// 1️⃣ PRIMERO - El ESPECÍFICO (search)
app.get('/api/clients/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json([]);
    }

    const result = await pool.query(
      `SELECT 
        customer_name,
        customer_phone,
        COUNT(*) as purchase_count,
        SUM(total_amount) as total_spent
      FROM sales
      WHERE user_id = $1 
        AND customer_name IS NOT NULL
        AND LOWER(customer_name) LIKE LOWER($2)
      GROUP BY customer_name, customer_phone
      ORDER BY total_spent DESC
      LIMIT 10`,
      [req.user.id, `%${q}%`]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al buscar clientes' });
  }
});

// 2️⃣ SEGUNDO - El genérico con parámetro
app.get('/api/clients/:name', authenticateToken, async (req, res) => {
  try {
    const { name } = req.params;

    const clientResult = await pool.query(
      `SELECT 
        customer_name,
        customer_phone,
        COUNT(*) as purchase_count,
        SUM(total_amount) as total_spent,
        MAX(sale_date) as last_purchase_date
      FROM sales
      WHERE user_id = $1 AND LOWER(customer_name) = LOWER($2)
      GROUP BY customer_name, customer_phone`,
      [req.user.id, name]
    );

    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }

    const client = clientResult.rows[0];

    const purchasesResult = await pool.query(
      `SELECT 
        id,
        sale_date,
        total_amount,
        discount_percentage,
        (SELECT COUNT(*) FROM sale_items WHERE sale_id = sales.id) as items_count
      FROM sales
      WHERE user_id = $1 AND LOWER(customer_name) = LOWER($2)
      ORDER BY sale_date DESC`,
      [req.user.id, name]
    );

    res.json({
      ...client,
      purchases: purchasesResult.rows,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener detalles del cliente' });
  }
});

// 3️⃣ TERCERO - Listar todos
app.get('/api/clients', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        customer_name,
        customer_phone,
        COUNT(*) as purchase_count,
        SUM(total_amount) as total_spent,
        MAX(sale_date) as last_purchase_date
      FROM sales
      WHERE user_id = $1 AND customer_name IS NOT NULL
      GROUP BY customer_name, customer_phone
      ORDER BY total_spent DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener clientes' });
  }
});

// ============================================
// INICIAR SERVIDOR
// ============================================

app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log(`✅ API disponible en http://localhost:${PORT}/api`);
});

module.exports = app;
