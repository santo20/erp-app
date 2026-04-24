// ============================================
// Frontend - Página de Ventas
// Archivo: app/sales/page.tsx
// Con AUTOCOMPLETE de clientes
// ============================================

'use client';
import Navbar from '@/components/Navbar';
import { useState, useEffect } from 'react';

interface Product {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;
}

interface CartItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  item_total: number;
}

interface ClientSuggestion {
  customer_name: string;
  customer_phone: string;
  purchase_count: number;
  total_spent: number;
}

export default function SalesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [customer_name, setCustomerName] = useState('');
  const [customer_phone, setCustomerPhone] = useState('');
  const [customerSuggestions, setCustomerSuggestions] = useState<ClientSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [discount_percentage, setDiscountPercentage] = useState('0');
  const [payment_method, setPaymentMethod] = useState('transfer');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [saleSubmitted, setSaleSubmitted] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Error');
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Función para buscar clientes
  const handleCustomerNameChange = async (value: string) => {
    setCustomerName(value);

    if (value.length < 2) {
      setCustomerSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/clients/search?q=${encodeURIComponent(value)}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCustomerSuggestions(data);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  // Función para seleccionar un cliente
  const selectCustomer = (name: string, phone: string) => {
    setCustomerName(name);
    setCustomerPhone(phone);
    setCustomerSuggestions([]);
    setShowSuggestions(false);
  };

  const addToCart = () => {
    if (!selectedProduct || !quantity) return;

    const product = products.find((p) => p.id === selectedProduct);
    if (!product) return;

    const qty = parseInt(quantity);
    if (qty <= 0 || qty > product.stock_quantity) {
      alert('Cantidad inválida o stock insuficiente');
      return;
    }

    const existingItem = cart.find((item) => item.product_id === selectedProduct);

    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.product_id === selectedProduct
            ? {
                ...item,
                quantity: item.quantity + qty,
                item_total: (item.quantity + qty) * item.unit_price,
              }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          product_id: selectedProduct,
          product_name: product.name,
          quantity: qty,
          unit_price: product.price,
          item_total: qty * product.price,
        },
      ]);
    }

    setSelectedProduct('');
    setQuantity('1');
  };

  const removeFromCart = (product_id: string) => {
    setCart(cart.filter((item) => item.product_id !== product_id));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.item_total, 0);
  const discount_amount = (subtotal * parseFloat(discount_percentage || '0')) / 100;
  const total = subtotal - discount_amount;

  const submitSale = async () => {
    if (cart.length === 0) {
      alert('El carrito está vacío');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/sales`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            customer_name: customer_name || 'Cliente',
            customer_phone: customer_phone || null,
            items: cart,
            discount_percentage: parseFloat(discount_percentage) || 0,
            payment_method,
            sale_date: saleDate,
          }),
        }
      );

      if (!response.ok) throw new Error('Error al registrar venta');

      // Resetear formulario
      setSaleSubmitted(true);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscountPercentage('0');
      setPaymentMethod('transfer');
      setSaleDate(new Date().toISOString().split('T')[0]);
      fetchProducts(); // Recargar productos para actualizar stock

      setTimeout(() => {
        setSaleSubmitted(false);
      }, 5000);
    } catch (error) {
      console.error('Error:', error);
      alert('Error al registrar la venta');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-600">Cargando productos...</p>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-gray-900">💰 Nueva Venta</h1>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Formulario y Carrito */}
            <div className="lg:col-span-2">
              {/* Mensaje de éxito */}
              {saleSubmitted && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
                  ✅ Venta registrada correctamente. Stock actualizado.
                </div>
              )}

              {/* Datos del Cliente */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  👤 Información del Cliente
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Nombre del Cliente con Autocomplete */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del Cliente
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={customer_name}
                        onChange={(e) => handleCustomerNameChange(e.target.value)}
                        onFocus={() => customer_name.length >= 2 && setShowSuggestions(true)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Ej: Juan Pérez"
                        autoComplete="off"
                      />

                      {/* Dropdown de sugerencias */}
                      {showSuggestions && customerSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-lg shadow-lg z-10 mt-1 max-h-64 overflow-y-auto">
                          {customerSuggestions.map((client, idx) => (
                            <button
                              key={idx}
                              onClick={() =>
                                selectCustomer(client.customer_name, client.customer_phone)
                              }
                              className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition"
                            >
                              <div className="font-medium text-gray-900">
                                {client.customer_name}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                📞 {client.customer_phone} • {client.purchase_count}{' '}
                                compra(s) • ${(Number(client.total_spent) || 0).toFixed(2)}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Teléfono */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      value={customer_phone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ej: 1234567890"
                    />
                  </div>
                </div>
              </div>

              {/* Fecha de Venta */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  📅 Fecha de Venta
                </h2>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha (por defecto: hoy)
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    ℹ️ Puedes cambiar la fecha para registrar ventas del pasado
                  </p>
                </div>
              </div>

              {/* Seleccionar Producto */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  📦 Agregar Productos
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Producto
                    </label>
                    <select
                      value={selectedProduct}
                      onChange={(e) => setSelectedProduct(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Seleccionar producto...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} - ${(Number(p.price) || 0).toFixed(2)} (
                          {p.stock_quantity} stock)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="1"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={addToCart}
                      className="w-full bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition font-semibold"
                    >
                      ➕ Agregar
                    </button>
                  </div>
                </div>
              </div>

              {/* Carrito */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  🛒 Productos en el Carrito
                </h2>

                {cart.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100 border-b border-gray-200">
                        <tr>
                          <th className="text-left px-4 py-2">Producto</th>
                          <th className="text-right px-4 py-2">Cantidad</th>
                          <th className="text-right px-4 py-2">Precio</th>
                          <th className="text-right px-4 py-2">Total</th>
                          <th className="text-center px-4 py-2">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {cart.map((item) => (
                          <tr key={item.product_id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">{item.product_name}</td>
                            <td className="text-right px-4 py-3">{item.quantity}</td>
                            <td className="text-right px-4 py-3">
                              ${(Number(item.unit_price) || 0).toFixed(2)}
                            </td>
                            <td className="text-right px-4 py-3 font-semibold">
                              ${(Number(item.item_total) || 0).toFixed(2)}
                            </td>
                            <td className="text-center px-4 py-3">
                              <button
                                onClick={() => removeFromCart(item.product_id)}
                                className="text-red-600 hover:text-red-800 font-bold"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">Carrito vacío</p>
                )}
              </div>
            </div>

            {/* Resumen y Pago */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow p-6 sticky top-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  💵 Resumen de Pago
                </h2>

                {/* Montos */}
                <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-semibold">
                      ${(Number(subtotal) || 0).toFixed(2)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Descuento (%)
                    </label>
                    <input
                      type="number"
                      value={discount_percentage}
                      onChange={(e) => setDiscountPercentage(e.target.value)}
                      min="0"
                      max="100"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-600">Descuento:</span>
                    <span className="font-semibold text-red-600">
                      -${(Number(discount_amount) || 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex justify-between text-lg font-bold pt-3">
                    <span>Total:</span>
                    <span className="text-green-600">
                      ${(Number(total) || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Método de Pago */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Método de Pago
                  </label>
                  <select
                    value={payment_method}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="transfer">🏦 Transferencia</option>
                    <option value="cash">💵 Efectivo</option>
                    <option value="card">💳 Tarjeta</option>
                    <option value="check">📋 Cheque</option>
                  </select>
                </div>

                {/* Botón Registrar */}
                <button
                  onClick={submitSale}
                  disabled={cart.length === 0}
                  className={`w-full py-3 rounded font-semibold text-white transition ${
                    cart.length === 0
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-green-500 hover:bg-green-600 active:scale-95'
                  }`}
                >
                  ✓ Registrar Venta
                </button>

                {/* Estadísticas rápidas */}
                <div className="mt-8 pt-6 border-t border-gray-200">
                  <p className="text-xs text-gray-500 mb-3">Resumen del carrito</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Productos:</span>
                      <span className="font-semibold">{cart.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Unidades:</span>
                      <span className="font-semibold">
                        {cart.reduce((sum, item) => sum + item.quantity, 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fecha:</span>
                      <span className="font-semibold text-blue-600">{saleDate}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
