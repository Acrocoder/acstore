CREATE DATABASE IF NOT EXISTS ac_store
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ac_store;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  category ENUM('Fashion', 'Electronics') NOT NULL,
  sub_category VARCHAR(80) NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  old_price DECIMAL(12, 2) NULL,
  image_url VARCHAR(2048) NOT NULL,
  badge VARCHAR(40) NULL,
  description TEXT NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_products_category (category),
  INDEX idx_products_name (name)
);

CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_email (email)
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner', 'catalog', 'orders', 'analyst') NOT NULL DEFAULT 'catalog',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_users_email (email)
);

CREATE TABLE IF NOT EXISTS delivery_zones (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  fee DECIMAL(12, 2) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_delivery_zones_name (name)
);

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_number VARCHAR(40) NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  delivery_zone_id INT UNSIGNED NULL,
  delivery_zone_name VARCHAR(100) NOT NULL,
  delivery_address VARCHAR(255) NOT NULL,
  delivery_fee DECIMAL(12, 2) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  total DECIMAL(12, 2) NOT NULL,
  payment_method ENUM('mobile_money', 'cash_on_delivery') NOT NULL,
  payment_reference VARCHAR(120) NULL,
  payment_status ENUM('pending', 'paid', 'failed') NOT NULL DEFAULT 'pending',
  status ENUM('pending_payment', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'processing',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_order_number (order_number),
  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_created (created_at),
  INDEX idx_orders_status (status),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_orders_delivery_zone FOREIGN KEY (delivery_zone_id) REFERENCES delivery_zones (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  product_name VARCHAR(120) NOT NULL,
  product_category ENUM('Fashion', 'Electronics') NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  line_total DECIMAL(12, 2) NOT NULL,
  PRIMARY KEY (id),
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
);

INSERT IGNORE INTO delivery_zones (name, fee) VALUES
  ('Kigali', 2000),
  ('Outside Kigali', 4000);

INSERT INTO products
  (name, category, sub_category, price, old_price, image_url, badge, description, stock)
SELECT * FROM (
  SELECT 'Everyday Leather Sneakers', 'Fashion', 'Shoes', 58000, 74000,
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85', 'BESTSELLER',
    'A clean everyday sneaker with a cushioned sole and a versatile, easy-to-style silhouette.', 18
  UNION ALL SELECT 'The Weekend Tote', 'Fashion', 'Bags', 45000, NULL,
    'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=85', 'JUST IN',
    'Roomy, lightweight and ready for wherever the day takes you.', 12
  UNION ALL SELECT 'Soft Knit Crew', 'Fashion', 'Clothing', 36000, 47000,
    'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85', NULL,
    'An easy layer in a soft, breathable knit. Made for repeat wear.', 24
  UNION ALL SELECT 'Studio Headphones', 'Electronics', 'Audio', 82000, 102000,
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85', 'SAVE 19%',
    'Comfort-first over-ear listening with rich sound for work, travel and everything in between.', 9
  UNION ALL SELECT 'Everyday Smartwatch', 'Electronics', 'Wearables', 120000, NULL,
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85', 'JUST IN',
    'A streamlined smartwatch for keeping up with your day, activity and notifications.', 7
  UNION ALL SELECT 'Compact Bluetooth Speaker', 'Electronics', 'Audio', 35000, 44000,
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85', NULL,
    'Big, clear sound in a compact speaker made to move from room to room.', 15
  UNION ALL SELECT 'Classic Denim Jacket', 'Fashion', 'Clothing', 67000, NULL,
    'https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=900&q=85', NULL,
    'A timeless denim layer with a relaxed fit that works through every season.', 10
  UNION ALL SELECT 'Wireless Earbuds', 'Electronics', 'Audio', 49000, 59000,
    'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85', 'POPULAR',
    'Pocket-sized wireless earbuds with a comfortable fit and clear, balanced sound.', 20
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM (SELECT id FROM products LIMIT 1) AS existing_products
);
