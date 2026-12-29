import { type FormEvent, useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminNews, AdminNewsCategory } from '../services/adminApi';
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

const statusLabels: Record<AdminNews['status'], string> = {
  DRAFT: 'Bản nháp',
  PUBLISHED: 'Đã xuất bản',
  UNPUBLISHED: 'Đã gỡ',
};

export function ContentManager({
  news,
  categories,
  loading,
  online,
  onReload,
  onToast,
}: {
  news: AdminNews[];
  categories: AdminNewsCategory[];
  loading: boolean;
  online: boolean;
  onReload: () => Promise<void>;
  onToast: (message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminNews['status']>('ALL');
  const [editing, setEditing] = useState<AdminNews | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [summary, setSummary] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [content, setContent] = useState('');

  const filtered = useMemo(
    () =>
      news.filter((item) => {
        const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
        const q = search.trim().toLowerCase();
        const matchQuery =
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q) ||
          item.authorName.toLowerCase().includes(q);
        return matchStatus && matchQuery;
      }),
    [news, search, statusFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setCategoryId(categories[0]?.id ?? '');
    setSummary('');
    setThumbnail('');
    setContent('');
    setError('');
    setDialogOpen(true);
  };

  const openEdit = (item: AdminNews) => {
    setEditing(item);
    setTitle(item.title);
    setSlug(item.slug);
    setCategoryId(item.categoryId);
    setSummary(item.summary ?? '');
    setThumbnail(item.thumbnail ?? '');
    setContent(item.content);
    setError('');
    setDialogOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !content.trim() || !categoryId) {
      setError('Vui lòng nhập đầy đủ Tiêu đề, Chuyên mục và Nội dung.');
      return;
    }
    if (!online) {
      setError('Không có kết nối Internet. Bài viết chưa được lưu.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await adminApi.saveNews({
        id: editing?.id,
        categoryId,
        title: title.trim(),
        slug: (slug.trim() || slugify(title)).slice(0, 120),
        summary: summary.trim() || undefined,
        thumbnail: thumbnail.trim() || undefined,
        content: content.trim(),
      });
      await onReload();
      setDialogOpen(false);
      onToast(editing ? 'Đã cập nhật bài viết.' : 'Đã tạo bài viết mới.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài viết.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (item: AdminNews, publish: boolean) => {
    try {
      await adminApi.setNewsPublished(item, publish);
      await onReload();
      onToast(publish ? 'Đã xuất bản bài viết.' : 'Đã gỡ xuất bản bài viết.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể thay đổi trạng thái bài viết.');
    }
  };

  const handleFeature = async (item: AdminNews) => {
    try {
      await adminApi.setNewsFeatured(item, !item.isFeatured);
      await onReload();
      onToast(!item.isFeatured ? 'Đã gắn tin nổi bật.' : 'Đã bỏ tin nổi bật.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể cập nhật tin nổi bật.');
    }
  };

  const handleDelete = async (item: AdminNews) => {
    if (!window.confirm(`Xóa bài viết "${item.title}"?`)) return;
    try {
      await adminApi.deleteNews(item);
      await onReload();
      onToast('Đã xóa bài viết.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể xóa bài viết.');
    }
  };

  return (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div className="filter-tabs">
          <button type="button" disabled={loading || !online} onClick={() => void onReload().catch(() => onToast('Không tải được tin mới.'))}>Làm mới</button>
          {(['ALL', 'DRAFT', 'PUBLISHED', 'UNPUBLISHED'] as const).map((status) => (
            <button
              key={status}
              className={statusFilter === status ? 'selected' : ''}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'ALL' ? 'Tất cả' : statusLabels[status]} {status === 'DRAFT' && `(${news.filter(n => n.status === 'DRAFT').length})`}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div className="toolbar-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bài viết..."
            />
          </div>
          <button className="button button-primary button-small" onClick={openCreate}>
            <Plus size={15} /> Thêm bài viết
          </button>
        </div>
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton-row"><span /><span /><span /></div>
        </div>
      ) : filtered.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>TIÊU ĐỀ</th>
                <th>CHUYÊN MỤC</th>
                <th>TÁC GIẢ</th>
                <th>TRẠNG THÁI</th>
                <th>NỔI BẬT</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    <small className="cell-sub">/{item.slug}</small>
                    {item.sources?.filter(s => s.sourceUrl.startsWith('https://')).map(s => (
                      <a key={s.sourceUrl} className="cell-sub" href={s.sourceUrl} target="_blank" rel="noreferrer">{s.sourceName} ↗</a>
                    ))}
                  </td>
                  <td>{item.categoryName}</td>
                  <td>{item.authorName}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        item.status === 'PUBLISHED'
                          ? 'finished'
                          : item.status === 'DRAFT'
                            ? 'upcoming'
                            : 'cancelled'
                      }`}
                    >
                      {statusLabels[item.status]}
                    </span>
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      title={item.isFeatured ? 'Bỏ nổi bật' : 'Gắn nổi bật'}
                      onClick={() => void handleFeature(item)}
                    >
                      <Star
                        size={16}
                        fill={item.isFeatured ? '#F59E0B' : 'none'}
                        color={item.isFeatured ? '#F59E0B' : '#94A3B8'}
                      />
                    </button>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="button button-outline button-small"
                        onClick={() => void handlePublish(item, item.status !== 'PUBLISHED')}
                      >
                        {item.status === 'PUBLISHED' ? 'Gỡ bài' : 'Xuất bản'}
                      </button>
                      <button className="icon-button" title="Chỉnh sửa" onClick={() => openEdit(item)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-button delete-action"
                        title="Xóa bài viết"
                        onClick={() => void handleDelete(item)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-notice">
          <div className="empty-icon"><FileText size={22} /></div>
          <h3>Chưa có bài viết</h3>
          <p>Tạo bài viết mới để xuất bản lên ứng dụng HAGL Fan Club.</p>
          <button className="button button-primary button-small" onClick={openCreate}>
            <Plus size={15} /> Thêm bài viết
          </button>
        </div>
      )}

      {dialogOpen ? (
        <div className="modal-backdrop" onMouseDown={() => setDialogOpen(false)}>
          <section
            className="modal-card modal-wide"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <header className="modal-header">
              <h2>{editing ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}</h2>
              <button className="icon-button" onClick={() => setDialogOpen(false)}>
                <X size={19} />
              </button>
            </header>
            {editing?.sources?.filter(s => s.sourceUrl.startsWith('https://')).map(s => (
              <a key={s.sourceUrl} className="button button-outline" href={s.sourceUrl} target="_blank" rel="noreferrer">Đọc nguồn {s.sourceName} ↗</a>
            ))}
            <form className="form-content" onSubmit={(e) => void handleSubmit(e)}>
              <div className="form-grid">
                <label className="form-field">
                  <span>Tiêu đề <i>*</i></span>
                  <input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!editing) setSlug(slugify(e.target.value));
                    }}
                    placeholder="Tiêu đề bài viết"
                  />
                </label>
                <label className="form-field">
                  <span>Slug URL <i>*</i></span>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="tieu-de-bai-viet"
                  />
                </label>
                <label className="form-field">
                  <span>Chuyên mục <i>*</i></span>
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Ảnh đại diện (URL)</span>
                  <input
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    placeholder="https://..."
                  />
                </label>
              </div>
              <label className="form-field">
                <span>Tóm tắt ngắn</span>
                <input
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Mô tả ngắn hiển thị ngoài danh sách"
                />
              </label>
              <label className="form-field">
                <span>Nội dung bài viết <i>*</i></span>
                <textarea
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Nhập nội dung chi tiết..."
                  style={{
                    width: '100%',
                    padding: 10,
                    borderRadius: 10,
                    border: '1px solid #cbd5e1',
                    fontFamily: 'inherit',
                  }}
                />
              </label>
              {error ? <div className="inline-error">{error}</div> : null}
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="button button-primary" disabled={saving}>
                  <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu bài viết'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  );
}
