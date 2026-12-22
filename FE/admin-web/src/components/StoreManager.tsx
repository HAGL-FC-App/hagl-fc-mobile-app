import { type FormEvent, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import type {
  AdminOrder,
  AdminProduct,
  AdminProductCategory,
} from '../services/adminApi';
import { adminApi } from '../services/adminApi';

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const formatVnd = (n: number) => `${n.toLocaleString('vi-VN')} ₫`;

const ORDER_STATUS_LABELS: Record<AdminOrder['status'], string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đang xử lý',
  SHIPPED: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

export function StoreManager({
  products,
  categories,
  orders,
  loading,
  online,
  onReload,
  onToast,
}: {
  products: AdminProduct[];
  categories: AdminProductCategory[];
  orders: AdminOrder[];
  loading: boolean;
  online: boolean;
  onReload: () => Promise<void>;
  onToast: (message: string) => void;
}) {
  const [tab, setTab] = useState<'PRODUCTS' | 'ORDERS'>('PRODUCTS');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [basePrice, setBasePrice] = useState('650000');
  const [thumbnail, setThumbnail] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [sizes, setSizes] = useState('S, M, L, XL');
  const [stockPerSize, setStockPerSize] = useState('10');
  const [isFeatured, setIsFeatured] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q)
    );
  }, [products, search]);

  const openForm = (product?: AdminProduct) => {
    setEditing(product ?? null);
    setName(product?.name ?? '');
    setSlug(product?.slug ?? '');
    setCategoryId(product?.categoryId ?? categories[0]?.id ?? '');
    setBasePrice(String(product?.basePrice ?? 650000));
    setThumbnail(product?.thumbnail ?? '');
    setDescription(product?.description ?? '');
    setSku(product?.variants[0]?.sku.replace(/-[^-]+$/, '') ?? 'HAGL-ITEM');
    setSizes(
      product?.variants.length
        ? product.variants.map((v) => v.size || 'Free').join(', ')
        : 'S, M, L, XL'
    );
    setStockPerSize(String(product?.variants[0]?.stock ?? 10));
    setIsFeatured(Boolean(product?.isFeatured));
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const priceNum = Number(basePrice);
    const stockNum = Number(stockPerSize);
    if (!name.trim() || !categoryId || !Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Vui lòng nhập Tên sản phẩm, Danh mục và Giá hợp lệ.');
      return;
    }
    if (!online) {
      setError('Không có kết nối Internet.');
      return;
    }
    const sizeList = sizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const baseSku = (sku.trim() || `HAGL-${Date.now()}`).toUpperCase();
    const variants = (sizeList.length ? sizeList : ['Free Size']).map((sz) => ({
      sku: `${baseSku}-${sz.replace(/\s+/g, '').toUpperCase()}`,
      size: sz,
      price: priceNum,
      stock: Number.isFinite(stockNum) && stockNum >= 0 ? stockNum : 10,
    }));

    setSaving(true);
    setError('');
    try {
      await adminApi.saveProduct({
        id: editing?.id,
        categoryId,
        name: name.trim(),
        slug: (slug.trim() || slugify(name)).slice(0, 120),
        description: description.trim() || undefined,
        basePrice: priceNum,
        thumbnail: thumbnail.trim() || undefined,
        status: 'AVAILABLE',
        isFeatured,
        variants,
      });
      await onReload();
      setModalOpen(false);
      onToast(editing ? 'Đã cập nhật sản phẩm.' : 'Đã thêm sản phẩm mới.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu sản phẩm.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div className="filter-tabs">
          <button
            className={tab === 'PRODUCTS' ? 'selected' : ''}
            onClick={() => setTab('PRODUCTS')}
          >
            Sản phẩm ({products.length})
          </button>
          <button
            className={tab === 'ORDERS' ? 'selected' : ''}
            onClick={() => setTab('ORDERS')}
          >
            Đơn hàng ({orders.length})
          </button>
        </div>

        {tab === 'PRODUCTS' ? (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="toolbar-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm sản phẩm..."
              />
            </div>
            <button className="button button-primary button-small" onClick={() => openForm()}>
              <Plus size={15} /> Thêm sản phẩm
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton-row"><span /><span /><span /></div>
        </div>
      ) : tab === 'PRODUCTS' ? (
        filteredProducts.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>SẢN PHẨM</th>
                  <th>DANH MỤC</th>
                  <th>GIÁ BÁN</th>
                  <th>PHÂN LOẠI / TỒN KHO</th>
                  <th>TRẠNG THÁI</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {p.thumbnail ? (
                            <img
                              src={p.thumbnail}
                              alt={p.name}
                              style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }}
                            />
                          ) : null}
                          <div>
                            <strong>{p.name}</strong>
                            <small className="cell-sub">{p.variants[0]?.sku ?? p.slug}</small>
                          </div>
                        </div>
                      </td>
                      <td>{p.categoryName}</td>
                      <td><strong>{formatVnd(p.basePrice)}</strong></td>
                      <td>
                        {p.variants.map((v) => `${v.size ?? 'Std'}(${v.stock})`).join(', ')}
                        <small className="cell-sub">Tổng: {totalStock}</small>
                      </td>
                      <td>
                        <span className={`status-badge ${totalStock > 0 ? 'finished' : 'cancelled'}`}>
                          {totalStock > 0 ? 'Còn hàng' : 'Hết hàng'}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="icon-button" onClick={() => openForm(p)}>
                            <Pencil size={15} />
                          </button>
                          <button
                            className="icon-button delete-action"
                            onClick={async () => {
                              if (!window.confirm(`Xóa sản phẩm "${p.name}"?`)) return;
                              try {
                                await adminApi.deleteProduct(p);
                                await onReload();
                                onToast('Đã xóa sản phẩm.');
                              } catch (err) {
                                onToast(err instanceof Error ? err.message : 'Không thể xóa.');
                              }
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-notice">
            <div className="empty-icon"><ShoppingBag size={22} /></div>
            <h3>Chưa có sản phẩm</h3>
            <p>Thêm sản phẩm áo đấu và phụ kiện HAGL Store.</p>
            <button className="button button-primary button-small" onClick={() => openForm()}>
              <Plus size={15} /> Thêm sản phẩm
            </button>
          </div>
        )
      ) : orders.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>MÃ ĐƠN</th>
                <th>KHÁCH HÀNG</th>
                <th>ĐỊA CHỈ</th>
                <th>TỔNG TIỀN</th>
                <th>TRẠNG THÁI</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.orderCode}</strong></td>
                  <td>
                    {o.recipientName}
                    <small className="cell-sub">{o.phone}</small>
                  </td>
                  <td>{o.shippingAddress}</td>
                  <td><strong>{formatVnd(o.totalAmount)}</strong></td>
                  <td>
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        try {
                          await adminApi.updateOrderStatus(o, e.target.value as AdminOrder['status']);
                          await onReload();
                          onToast(`Đã cập nhật đơn ${o.orderCode}.`);
                        } catch (err) {
                          onToast(err instanceof Error ? err.message : 'Không thể cập nhật.');
                        }
                      }}
                      style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                    >
                      {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-notice">
          <div className="empty-icon"><ShoppingBag size={22} /></div>
          <h3>Chưa có đơn hàng</h3>
          <p>Đơn hàng người hâm mộ đặt trên Mobile App sẽ hiển thị tại đây.</p>
        </div>
      )}

      {modalOpen ? (
        <div className="modal-backdrop" onMouseDown={() => setModalOpen(false)}>
          <section className="modal-card modal-wide" onMouseDown={(e) => e.stopPropagation()}>
            <header className="modal-header">
              <h2>{editing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
              <button className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={19} />
              </button>
            </header>
            <form className="form-content" onSubmit={(e) => void handleSubmit(e)}>
              <div className="form-grid">
                <label className="form-field">
                  <span>Tên sản phẩm <i>*</i></span>
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editing) setSlug(slugify(e.target.value));
                    }}
                  />
                </label>
                <label className="form-field">
                  <span>Slug <i>*</i></span>
                  <input value={slug} onChange={(e) => setSlug(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Danh mục <i>*</i></span>
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Giá bán (VNĐ) <i>*</i></span>
                  <input type="number" min="0" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Mã SKU gốc</span>
                  <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="HAGL-KIT-24" />
                </label>
                <label className="form-field">
                  <span>Các kích cỡ (cách nhau dấu phẩy)</span>
                  <input value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="S, M, L, XL" />
                </label>
                <label className="form-field">
                  <span>Tồn kho mỗi size</span>
                  <input type="number" min="0" value={stockPerSize} onChange={(e) => setStockPerSize(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Ảnh sản phẩm (URL)</span>
                  <input value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} placeholder="https://..." />
                </label>
              </div>
              <label className="form-field">
                <span>Mô tả sản phẩm</span>
                <input value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Sản phẩm nổi bật (HOT)
              </label>
              {error ? <div className="inline-error">{error}</div> : null}
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={() => setModalOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="button button-primary" disabled={saving}>
                  <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu sản phẩm'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  );
}
