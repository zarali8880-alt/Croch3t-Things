import React, { useEffect, useState } from 'react';
import { Boxes, Plus } from 'lucide-react';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminInventoryPage: React.FC = () => {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [movements, setMovements] = useState<Array<Record<string, unknown>>>([]);
  const [materials, setMaterials] = useState<Array<Record<string, unknown>>>([]);

  const [adjustProductId, setAdjustProductId] = useState<number | null>(null);
  const [delta, setDelta] = useState('1');
  const [reason, setReason] = useState('');
  const [stockMode, setStockMode] = useState('made_to_order');
  const [msg, setMsg] = useState('');

  const [matName, setMatName] = useState('');
  const [matCat, setMatCat] = useState('Yarn');
  const [matUnit] = useState('skein');
  const [matQty, setMatQty] = useState('10');

  const load = async () => {
    const res = await adminFetch<{
      items: Array<Record<string, unknown>>;
      movements: Array<Record<string, unknown>>;
      materials: Array<Record<string, unknown>>;
    }>('/api/admin/inventory');
    setItems(res.items);
    setMovements(res.movements);
    setMaterials(res.materials);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProductId) return;
    setMsg('');
    try {
      await adminFetch(`/api/admin/inventory/${adjustProductId}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ delta: Number(delta), reason, stockMode }),
      });
      setAdjustProductId(null);
      setReason('');
      setMsg('Stock adjusted and logged.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Stock adjustment failed');
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/inventory/materials', {
      method: 'POST',
      body: JSON.stringify({ name: matName, category: matCat, unit: matUnit, quantity: Number(matQty) }),
    });
    setMatName('');
    await load();
  };

  const updateMaterialQty = async (id: number, quantity: number) => {
    if (quantity < 0) return;
    await adminFetch(`/api/admin/inventory/materials/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    await load();
  };

  return (
    <AdminLayout title="Inventory & Raw Materials">
      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      {/* Product Stock Table */}
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto mb-6 boutique-shadow">
        <div className="p-4 border-b border-[#E2CBB6] flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Product Stock Levels</h2>
          <span className="text-xs text-[#713B13]">{items.length} products tracked</span>
        </div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3] text-[#48270F]">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Mode</th>
              <th className="p-3">Available</th>
              <th className="p-3">Reserved</th>
              <th className="p-3 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {items.map((item) => (
              <tr key={String(item.product_id)}>
                <td className="p-3 font-medium text-[#48270F]">{String(item.name_en)}</td>
                <td className="p-3 font-mono text-xs">{String(item.sku)}</td>
                <td className="p-3 capitalize text-xs">{String(item.stock_mode).replace(/_/g, ' ')}</td>
                <td className="p-3 font-bold">
                  <span className={Number(item.available_qty) <= Number(item.low_stock_threshold) ? 'text-amber-800' : ''}>
                    {String(item.available_qty)}
                  </span>
                </td>
                <td className="p-3">{String(item.reserved_qty)}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustProductId(Number(item.product_id));
                      setStockMode(String(item.stock_mode));
                    }}
                    className="rounded-lg bg-[#713B13] text-[#FFFCF8] px-3 py-1 text-xs cursor-pointer"
                  >
                    Adjust
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Adjust Stock Modal */}
      {adjustProductId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#342014]/50">
          <form onSubmit={handleAdjust} className="w-full max-w-md rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-xl font-semibold text-[#48270F]">Adjust Stock</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity Change (+add / -remove) *</label>
              <input
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stock Mode</label>
              <select
                value={stockMode}
                onChange={(e) => setStockMode(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              >
                <option value="ready_stock">Ready Stock</option>
                <option value="made_to_order">Made to Order</option>
                <option value="preorder">Preorder</option>
                <option value="custom_only">Custom Order Only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mandatory Reason *</label>
              <input
                type="text"
                required
                placeholder="e.g. Finished new batch / Damaged clasp"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustProductId(null)} className="px-4 py-2 rounded-full border border-[#DFC2A9] text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#48270F] text-[#FFFCF8] text-xs font-medium cursor-pointer">
                Save Adjustment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Raw Craft Materials + Stock History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4 boutique-shadow">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-[#713B13]" />
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Raw Craft Materials</h2>
          </div>

          <form onSubmit={handleAddMaterial} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input
              required
              placeholder="Material name"
              value={matName}
              onChange={(e) => setMatName(e.target.value)}
              className="col-span-2 rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2.5 py-1.5 text-xs"
            />
            <input
              placeholder="Category"
              value={matCat}
              onChange={(e) => setMatCat(e.target.value)}
              className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              min={0}
              placeholder="Qty"
              value={matQty}
              onChange={(e) => setMatQty(e.target.value)}
              className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2.5 py-1.5 text-xs"
            />
            <button type="submit" className="rounded-lg bg-[#713B13] text-[#FFFCF8] px-3 py-1.5 text-xs inline-flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="space-y-2">
            {materials.map((m) => (
              <div key={String(m.id)} className="flex items-center justify-between rounded-xl bg-[#F8EDE3]/50 px-3 py-2 text-xs">
                <div>
                  <p className="font-semibold text-[#48270F]">{String(m.name)}</p>
                  <p className="text-[#493426]/70">{String(m.category)} • Low alert ≤ {String(m.low_threshold)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void updateMaterialQty(Number(m.id), Number(m.quantity) - 1)}
                    className="w-6 h-6 rounded bg-[#FFFCF8] border border-[#DFC2A9] cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-bold min-w-[54px] text-center">
                    {String(m.quantity)} {String(m.unit)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void updateMaterialQty(Number(m.id), Number(m.quantity) + 1)}
                    className="w-6 h-6 rounded bg-[#FFFCF8] border border-[#DFC2A9] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 boutique-shadow">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Recent Stock Movements</h2>
          <div className="max-h-80 overflow-y-auto space-y-2">
            {movements.length === 0 ? (
              <p className="text-xs text-[#493426]/70">No stock adjustments recorded yet.</p>
            ) : (
              movements.map((mv) => (
                <div key={String(mv.id)} className="rounded-xl bg-[#F8EDE3]/50 px-3 py-2 text-xs flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#48270F]">{String(mv.product_name)}</p>
                    <p className="text-[#493426]/80">{String(mv.reason)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-bold ${Number(mv.quantity_delta) > 0 ? 'text-emerald-800' : 'text-amber-800'}`}>
                      {Number(mv.quantity_delta) > 0 ? `+${String(mv.quantity_delta)}` : String(mv.quantity_delta)}
                    </span>
                    <p className="text-[10px] text-[#493426]/70">New: {String(mv.new_qty)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
