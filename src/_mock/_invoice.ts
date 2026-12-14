/*
 * Project: Umbrella-POS 
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 *
 * Unauthorized copying, distribution, or modification of this file
 * is strictly prohibited.
 *
 * Developed by: Umbrella Intelligence Private Limited
 * Date: 2026-04-15
 */
import { _id, _price, _times, _company, _boolean, _fullName } from './_mock';

// ----------------------------------------------------------------------

export const _customers = [...Array(24)].map((_, index) => ({
  id: _id(index),
  name: _fullName(index),
  company: _company(index),
  email: `customer${index + 1}@example.com`,
  phone: `+1 555-010${index}`,
  status: index % 3 ? 'active' : 'inactive',
  totalOrders: Math.floor(Math.random() * 20),
  totalSpent: _price(index) * 10,
}));

export const _suppliers = [...Array(12)].map((_, index) => ({
  id: _id(index),
  name: _fullName(index + 5),
  company: _company(index + 2),
  email: `supplier${index + 1}@example.com`,
  phone: `+1 555-020${index}`,
  category: ['Electronics', 'Clothing', 'Food', 'Furniture'][index % 4],
  status: _boolean(index) ? 'active' : 'inactive',
}));

export const _stockItems = [...Array(20)].map((_, index) => ({
  id: _id(index),
  name: ['Product A', 'Product B', 'Product C', 'Product D'][index % 4],
  category: ['Electronics', 'Furniture', 'Stationery'][index % 3],
  quantity: Math.floor(Math.random() * 100),
  minQuantity: 10,
  price: _price(index),
  status: Math.floor(Math.random() * 100) < 15 ? 'low_stock' : 'in_stock',
}));

export const _orders = [...Array(15)].map((_, index) => ({
  id: _id(index),
  orderNumber: `ORD-${1000 + index}`,
  customer: _fullName(index),
  date: _times(index),
  amount: _price(index) * 2,
  status: ['completed', 'pending', 'cancelled'][index % 3],
}));
