// ============================================
// Frontend - Página de Reportes CON EXCEL DETALLADO
// Archivo: app/reports/page.tsx
// ============================================

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Script from 'next/script';

interface SalesData {
  date: string;
  transactions: number;
  revenue: number;
  discounts: number;
}

interface SalesDetail {
  date: string;
  customer_name: string;
  total_amount: number;
  discount_amount: number;
  discount_percentage: number;
  items_count: number;
  categories: string;
}

interface CategoryRevenueData {
  category: string;
  type: string;
  count: number;
  total: number;
}

interface SaleDetail {
  id: string;
  customer_name: string;
  customer_phone: string;
  sale_date: string;
  subtotal: number;
  discount_amount: number;
  discount_percentage: number;
  total_amount: number;
  payment_method: string;
  items: Array<{
    id: string;
    product_id: string;
    product_name: string;
    quantity: number;
    unit_price: number;
    item_total: number;
  }>;
}

interface DayVenta {
  id: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  discount_percentage: number;
  payment_method: string;
}

export default function ReportsPage() {
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryRevenueData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  const defaultEndDate = today.toISOString().split('T')[0];
  const defaultStartDate = thirtyDaysAgo.toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [activeTab, setActiveTab] = useState('sales');

  const [dayVentas, setDayVentas] = useState<DayVenta[]>([]);
  const [selectedSale, setSelectedSale] = useState<SaleDetail | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      fetchReports();
    }
  }, [startDate, endDate]);

  const fetchReports = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');

      if (!token) {
        setError('No hay token de autenticación');
        setLoading(false);
        return;
      }

      const salesResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reports/sales?start_date=${startDate}&end_date=${endDate}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (salesResponse.ok) {
        const data = await salesResponse.json();
        setSalesData(Array.isArray(data) ? data : []);
      }

      const categoryResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reports/categories?start_date=${startDate}&end_date=${endDate}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (categoryResponse.ok) {
        const data = await categoryResponse.json();
        setCategoryData(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Error desconocido';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const fetchDayVentas = async (date: string) => {
    try {
      const token = localStorage.getItem('token');
      const cleanDate = date.split('T')[0];

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/sales?start_date=${cleanDate}&end_date=${cleanDate}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const data = await response.json();
        setDayVentas(Array.isArray(data) ? data : []);
        setSelectedDate(cleanDate);
        setSelectedSale(null);
      }
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const fetchSaleDetail = async (saleId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/sales/${saleId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const data = await response.json();
        setSelectedSale(data);
      }
    } catch (err) {
      console.error('Error:', err);
    }
  };

  // Función para descargar Excel detallado
  const downloadDetailedExcel = async () => {
    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reports/sales-detail?start_date=${startDate}&end_date=${endDate}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (!response.ok) {
        alert('Error al obtener datos');
        return;
      }

      const data = await response.json();

      // Verificar que xlsx esté disponible
      if (typeof window === 'undefined' || !(window as any).XLSX) {
        alert('Cargando librería, intenta de nuevo en 2 segundos');
        return;
      }

      // Preparar datos
      const excelData = data.map((row: SalesDetail) => ({
        //'Fecha': row.date,
        'Fecha': new Date(row.date),
        'Cliente': row.customer_name,
        'Total': row.total_amount,
        'Descuento': row.discount_amount,
        'Descuento %': row.discount_percentage,
        'Categorías': row.categories || '-',
        'Items': row.items_count,
      }));

      // Crear workbook
      const ws = (window as any).XLSX.utils.json_to_sheet(excelData);
      const wb = (window as any).XLSX.utils.book_new();
      (window as any).XLSX.utils.book_append_sheet(wb, ws, 'Ventas');

      // Descargar
      (window as any).XLSX.writeFile(wb, `reporte-detallado-${startDate}-a-${endDate}.xlsx`);
    } catch (error) {
      console.error('Error:', error);
      alert('Error al descargar Excel');
    }
  };

  const totalTransactions = salesData.reduce(
    (sum, item) => sum + (Number(item.transactions) || 0),
    0
  );
  const totalRevenue = salesData.reduce(
    (sum, item) => sum + (Number(item.revenue) || 0),
    0
  );
  const totalDiscounts = salesData.reduce(
    (sum, item) => sum + (Number(item.discounts) || 0),
    0
  );
  const avgTransactionValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  const categoriesGrouped = categoryData.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = {
        category: item.category,
        income: 0,
        expense: 0,
        count: 0,
      };
    }
    if (item.type === 'income') {
      acc[item.category].income = (Number(acc[item.category].income) || 0) + (Number(item.total) || 0);
    } else if (item.type === 'expense') {
      acc[item.category].expense = (Number(acc[item.category].expense) || 0) + (Number(item.total) || 0);
    }
    acc[item.category].count += item.count;
    return acc;
  }, {} as Record<string, any>);

  const categoriesArray = Object.values(categoriesGrouped);

  const exportToCSV = () => {
    const headers = ['Fecha', 'Transacciones', 'Ingresos', 'Descuentos'];
    const csvData = salesData.map((item) => [
      item.date.split('T')[0],
      item.transactions,
      item.revenue,
      item.discounts,
    ]);

    const csv = [headers, ...csvData].map((row) => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-ventas-${startDate}-a-${endDate}.csv`;
    a.click();
  };

  const getPaymentIcon = (method: string) => {
    switch (method) {
      case 'transfer': return '🏦';
      case 'cash': return '💵';
      case 'card': return '💳';
      case 'check': return '📋';
      default: return '💰';
    }
  };

  const getPaymentLabel = (method: string) => {
    switch (method) {
      case 'transfer': return 'Transferencia';
      case 'cash': return 'Efectivo';
      case 'card': return 'Tarjeta';
      case 'check': return 'Cheque';
      default: return method;
    }
  };

  return (
    <>
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" />
      
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-gray-900">📊 Reportes</h1>
            <p className="text-gray-500 mt-1">Análisis de ventas e ingresos por categoría</p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
              <p className="text-red-700 font-semibold">❌ Error: {error}</p>
            </div>
          )}

          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Filtrar por Período</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Desde</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hasta</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-end">
                <button
                  onClick={exportToCSV}
                  className="w-full bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition font-semibold"
                >
                  📥 CSV Diario
                </button>
              </div>

              <div className="flex items-end">
                <button
                  onClick={downloadDetailedExcel}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition font-semibold"
                >
                  📊 Excel Detallado
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
              <div className="text-sm text-gray-600 font-medium">Total de Transacciones</div>
              <div className="text-3xl font-bold text-blue-600 mt-2">{totalTransactions}</div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
              <div className="text-sm text-gray-600 font-medium">Ingresos Netos</div>
              <div className="text-3xl font-bold text-green-600 mt-2">
                ${(Number(totalRevenue) || 0).toFixed(2)}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
              <div className="text-sm text-gray-600 font-medium">Promedio/Transacción</div>
              <div className="text-3xl font-bold text-yellow-600 mt-2">
                ${(Number(avgTransactionValue) || 0).toFixed(2)}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
              <div className="text-sm text-gray-600 font-medium">Descuentos Aplicados</div>
              <div className="text-3xl font-bold text-red-600 mt-2">
                ${(Number(totalDiscounts) || 0).toFixed(2)}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-8">
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('sales')}
                  className={`px-6 py-4 font-medium transition ${
                    activeTab === 'sales'
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  📈 Ventas por Día
                </button>
                <button
                  onClick={() => setActiveTab('categories')}
                  className={`px-6 py-4 font-medium transition ${
                    activeTab === 'categories'
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  📦 Ingresos por Categoría
                </button>
              </div>
            </div>

            <div className="p-6">
              {loading ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">Cargando reportes...</p>
                </div>
              ) : activeTab === 'sales' ? (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Ventas por Día ({startDate} a {endDate})
                  </h3>

                  {salesData.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 border-b border-gray-200">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Fecha</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Transacciones</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Ingresos Netos</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Descuentos</th>
                            <th className="text-center px-4 py-3 font-semibold text-gray-700">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {salesData.map((item, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-gray-900 font-semibold">{item.date.split('T')[0]}</td>
                              <td className="text-right px-4 py-3 font-semibold">{item.transactions}</td>
                              <td className="text-right px-4 py-3 text-green-600 font-bold">
                                ${(Number(item.revenue) || 0).toFixed(2)}
                              </td>
                              <td className="text-right px-4 py-3 text-red-600 font-semibold">
                                ${(Number(item.discounts) || 0).toFixed(2)}
                              </td>
                              <td className="text-center px-4 py-3">
                                <button
                                  onClick={() => fetchDayVentas(item.date)}
                                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-1 rounded font-semibold transition"
                                >
                                  Ver
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No hay datos de ventas en este período</p>
                  )}
                </div>
              ) : (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    💰 Ingresos por Categoría ({startDate} a {endDate})
                  </h3>

                  {categoriesArray.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 border-b border-gray-200">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Categoría</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Transacciones</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Ingresos</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Gastos</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">Neto</th>
                            <th className="text-right px-4 py-3 font-semibold text-gray-700">% del Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {categoriesArray.map((cat, index) => {
                            const neto = (Number(cat.income) || 0) - (Number(cat.expense) || 0);
                            const percentageOfTotal =
                              totalRevenue > 0
                                ? (((Number(cat.income) || 0) / totalRevenue) * 100).toFixed(1)
                                : 0;

                            return (
                              <tr key={index} className="hover:bg-gray-50">
                                <td className="px-4 py-3 font-medium text-gray-900">{cat.category}</td>
                                <td className="text-right px-4 py-3 font-semibold">{cat.count}</td>
                                <td className="text-right px-4 py-3 text-green-600 font-semibold">
                                  ${(Number(cat.income) || 0).toFixed(2)}
                                </td>
                                <td className="text-right px-4 py-3 text-red-600 font-semibold">
                                  ${(Number(cat.expense) || 0).toFixed(2)}
                                </td>
                                <td className="text-right px-4 py-3 font-bold text-blue-600">${neto.toFixed(2)}</td>
                                <td className="text-right px-4 py-3 font-semibold text-purple-600">{percentageOfTotal}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                        {/* ✅ FILA DE TOTALES */}
                        <tfoot className="bg-gray-50 border-t-2 border-gray-300">
                          <tr>
                            <td className="px-4 py-3 font-bold text-gray-900">TOTAL</td>
                            <td className="text-right px-4 py-3 font-bold">
                              {categoriesArray.reduce((sum, cat) => sum + (Number(cat.count) || 0), 0)}
                            </td>
                            <td className="text-right px-4 py-3 font-bold text-green-600">
                              ${categoriesArray
                                .reduce((sum, cat) => sum + (Number(cat.income) || 0), 0)
                                .toFixed(2)}
                            </td>
                            <td className="text-right px-4 py-3 font-bold text-red-600">
                              ${categoriesArray
                                .reduce((sum, cat) => sum + (Number(cat.expense) || 0), 0)
                                .toFixed(2)}
                            </td>
                            <td className="text-right px-4 py-3 font-bold text-blue-600">
                              ${(
                                categoriesArray.reduce((sum, cat) => sum + (Number(cat.income) || 0), 0) -
                                categoriesArray.reduce((sum, cat) => sum + (Number(cat.expense) || 0), 0)
                              ).toFixed(2)}
                            </td>
                            <td className="text-right px-4 py-3 font-bold text-purple-600">100%</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No hay datos de categorías</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* SECCIÓN DE DETALLES DEL DÍA */}
          {selectedDate && dayVentas.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6 mb-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Ventas del {selectedDate} ({dayVentas.length} transacciones)
                </h2>
                <button
                  onClick={() => {
                    setSelectedDate(null);
                    setDayVentas([]);
                    setSelectedSale(null);
                  }}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-900 px-4 py-2 rounded font-semibold transition"
                >
                  Cerrar
                </button>
              </div>

              {!selectedSale ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {dayVentas.map((venta) => (
                    <button
                      key={venta.id}
                      onClick={() => fetchSaleDetail(venta.id)}
                      className="text-left p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
                    >
                      <p className="font-bold text-lg text-gray-900">{venta.customer_name}</p>
                      <p className="text-sm text-gray-600 mt-2">
                        {getPaymentIcon(venta.payment_method)} {getPaymentLabel(venta.payment_method)}
                      </p>
                      <div className="mt-3 flex justify-between items-end">
                        <span className="text-xs text-blue-600 font-semibold">Click para detalles</span>
                        <span className="text-lg font-bold text-green-600">
                          ${(Number(venta.total_amount) || 0).toFixed(2)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div>
                  <button
                    onClick={() => setSelectedSale(null)}
                    className="text-blue-600 hover:text-blue-800 font-semibold mb-6"
                  >
                    ← Volver a lista
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 rounded-lg p-6 border-2 border-blue-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">👤 Cliente</h3>
                      <p className="text-lg font-bold text-gray-900">{selectedSale.customer_name}</p>
                      {selectedSale.customer_phone && (
                        <p className="text-gray-600 mt-2">📞 {selectedSale.customer_phone}</p>
                      )}
                      <p className="text-sm text-gray-600 mt-4">
                        Fecha: {new Date(selectedSale.sale_date).toLocaleDateString('es-ES')}
                      </p>
                    </div>

                    <div className="bg-green-50 rounded-lg p-6 border-2 border-green-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">💰 Resumen</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Subtotal:</span>
                          <span className="font-semibold">
                            ${(Number(selectedSale.subtotal) || 0).toFixed(2)}
                          </span>
                        </div>
                        {selectedSale.discount_percentage > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Descuento ({selectedSale.discount_percentage}%):</span>
                            <span className="font-semibold text-red-600">
                              -${(Number(selectedSale.discount_amount) || 0).toFixed(2)}
                            </span>
                          </div>
                        )}
                        <div className="border-t border-green-300 pt-2 flex justify-between">
                          <span className="font-bold">Total Neto:</span>
                          <span className="font-bold text-green-600 text-lg">
                            ${(Number(selectedSale.total_amount) || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">📦 Productos</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 border-b border-gray-200">
                          <tr>
                            <th className="text-left px-4 py-2 font-semibold">Producto</th>
                            <th className="text-right px-4 py-2 font-semibold">Cantidad</th>
                            <th className="text-right px-4 py-2 font-semibold">Precio</th>
                            <th className="text-right px-4 py-2 font-semibold">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {selectedSale.items && selectedSale.items.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">{item.product_name}</td>
                              <td className="text-right px-4 py-2">{item.quantity}</td>
                              <td className="text-right px-4 py-2">
                                ${(Number(item.unit_price) || 0).toFixed(2)}
                              </td>
                              <td className="text-right px-4 py-2 font-bold text-blue-600">
                                ${(Number(item.item_total) || 0).toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link
                href="/sales"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">💰</div>
                <div className="text-sm font-medium text-gray-900">Nueva Venta</div>
              </Link>

              <Link
                href="/dashboard"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">📊</div>
                <div className="text-sm font-medium text-gray-900">Dashboard</div>
              </Link>

              <Link
                href="/inventory"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">📦</div>
                <div className="text-sm font-medium text-gray-900">Inventario</div>
              </Link>

              <button
                onClick={() => fetchReports()}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">🔄</div>
                <div className="text-sm font-medium text-gray-900">Recargar</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
