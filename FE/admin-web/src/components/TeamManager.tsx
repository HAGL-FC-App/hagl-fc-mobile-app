import { type FormEvent, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, UsersRound, X } from 'lucide-react';
import type {
  AdminLineupEntry,
  AdminMatch,
  AdminPlayer,
  AdminPlayerPosition,
  AdminPlayerStatus,
  AdminStaff,
} from '../services/adminApi';
import { adminApi } from '../services/adminApi';

const POS_LABELS: Record<AdminPlayerPosition, string> = {
  GK: 'Thủ môn',
  DF: 'Hậu vệ',
  MF: 'Tiền vệ',
  FW: 'Tiền đạo',
};

const STATUS_LABELS: Record<AdminPlayerStatus, string> = {
  ACTIVE: 'Đang thi đấu',
  INJURED: 'Chấn thương',
  SUSPENDED: 'Treo giò',
  RETIRED: 'Giải nghệ',
};

export function TeamManager({
  players,
  staff,
  matches,
  loading,
  online,
  onReload,
  onToast,
}: {
  players: AdminPlayer[];
  staff: AdminStaff[];
  matches: AdminMatch[];
  loading: boolean;
  online: boolean;
  onReload: () => Promise<void>;
  onToast: (message: string) => void;
}) {
  const [tab, setTab] = useState<'PLAYERS' | 'STAFF' | 'LINEUP'>('PLAYERS');
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | AdminPlayerPosition>('ALL');

  // Player modal state
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<AdminPlayer | null>(null);
  const [pName, setPName] = useState('');
  const [pNumber, setPNumber] = useState('10');
  const [pPos, setPPos] = useState<AdminPlayerPosition>('MF');
  const [pStatus, setPStatus] = useState<AdminPlayerStatus>('ACTIVE');
  const [pNationality, setPNationality] = useState('');
  const [pDob, setPDob] = useState('');
  const [pAvatar, setPAvatar] = useState('');
  const [staffAvatar, setStaffAvatar] = useState('');
  const [pHeight, setPHeight] = useState('');
  const [pWeight, setPWeight] = useState('');
  const [pError, setPError] = useState('');
  const [saving, setSaving] = useState(false);

  // Staff modal state
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<AdminStaff | null>(null);
  const [sName, setSName] = useState('');
  const [sRole, setSRole] = useState('');
  const [sError, setSError] = useState('');

  // Lineup tab state
  const [selectedMatchId, setSelectedMatchId] = useState(matches[0]?.id ?? '');
  const [startingIds, setStartingIds] = useState<string[]>([]);
  const [subIds, setSubIds] = useState<string[]>([]);

  const filteredPlayers = useMemo(
    () =>
      players.filter((p) => {
        const matchPos = posFilter === 'ALL' || p.position === posFilter;
        const q = search.trim().toLowerCase();
        const matchQ = !q || p.fullName.toLowerCase().includes(q) || String(p.shirtNumber) === q;
        return matchPos && matchQ;
      }),
    [players, posFilter, search]
  );

  const openPlayerForm = (player?: AdminPlayer) => {
    setEditingPlayer(player ?? null);
    setPName(player?.fullName ?? '');
    setPNumber(String(player?.shirtNumber ?? ''));
    setPPos(player?.position ?? 'MF');
    setPStatus(player?.status ?? 'ACTIVE');
    setPNationality(player?.nationality ?? '');
    setPDob(player?.dateOfBirth?.slice(0, 10) ?? '');
    setPAvatar(player?.avatar ?? '');
    setPHeight(player?.height != null ? String(player.height) : '');
    setPWeight(player?.weight != null ? String(player.weight) : '');
    setPError('');
    setPlayerModalOpen(true);
  };

  const submitPlayer = async (event: FormEvent) => {
    event.preventDefault();
    const num = Number(pNumber);
    if (!pName.trim() || !Number.isInteger(num) || num < 1 || num > 99) {
      setPError('Nhập họ tên và số áo hợp lệ (1–99).');
      return;
    }
    if (!online) {
      setPError('Không có kết nối Internet.');
      return;
    }
    setSaving(true);
    setPError('');
    try {
      await adminApi.savePlayer({
        id: editingPlayer?.id,
        fullName: pName.trim(),
        shirtNumber: num,
        position: pPos,
        status: pStatus,
        nationality: pNationality.trim() || undefined,
        dateOfBirth: pDob || undefined,
        avatar: pAvatar.trim() || undefined,
        height: pHeight ? Number(pHeight) : undefined,
        weight: pWeight ? Number(pWeight) : undefined,
      });
      await onReload();
      setPlayerModalOpen(false);
      onToast(editingPlayer ? 'Đã cập nhật cầu thủ.' : 'Đã thêm cầu thủ mới.');
    } catch (err) {
      setPError(err instanceof Error ? err.message : 'Không thể lưu cầu thủ.');
    } finally {
      setSaving(false);
    }
  };

  const openStaffForm = (member?: AdminStaff) => {
    setEditingStaff(member ?? null);
    setSName(member?.fullName ?? '');
    setSRole(member?.role ?? '');
    setStaffAvatar(member?.avatar ?? '');
    setSError('');
    setStaffModalOpen(true);
  };

  const submitStaff = async (event: FormEvent) => {
    event.preventDefault();
    if (!sName.trim() || !sRole.trim()) {
      setSError('Vui lòng nhập họ tên và chức vụ.');
      return;
    }
    setSaving(true);
    setSError('');
    try {
      await adminApi.saveStaff({
        id: editingStaff?.id,
        fullName: sName.trim(),
        role: sRole.trim(),
        avatar: staffAvatar.trim() || undefined,
      });
      await onReload();
      setStaffModalOpen(false);
      onToast(editingStaff ? 'Đã cập nhật ban huấn luyện.' : 'Đã thêm thành viên ban huấn luyện.');
    } catch (err) {
      setSError(err instanceof Error ? err.message : 'Không thể lưu ban huấn luyện.');
    } finally {
      setSaving(false);
    }
  };

  const toggleLineupRole = (playerId: string, role: 'START' | 'SUB') => {
    if (role === 'START') {
      if (startingIds.includes(playerId)) {
        setStartingIds((ids) => ids.filter((id) => id !== playerId));
      } else {
        if (startingIds.length >= 11) {
          onToast('Đội hình đá chính tối đa 11 cầu thủ.');
          return;
        }
        setSubIds((ids) => ids.filter((id) => id !== playerId));
        setStartingIds((ids) => [...ids, playerId]);
      }
    } else {
      if (subIds.includes(playerId)) {
        setSubIds((ids) => ids.filter((id) => id !== playerId));
      } else {
        setStartingIds((ids) => ids.filter((id) => id !== playerId));
        setSubIds((ids) => [...ids, playerId]);
      }
    }
  };

  const handleSaveLineup = async () => {
    const match = matches.find((m) => m.id === selectedMatchId);
    if (!match) {
      onToast('Vui lòng chọn trận đấu.');
      return;
    }
    const entries: AdminLineupEntry[] = [];
    for (const pid of startingIds) {
      const p = players.find((item) => item.id === pid);
      if (p) {
        entries.push({
          playerId: p.id,
          teamId: p.teamId ?? match.homeTeamId ?? '',
          shirtNumber: p.shirtNumber,
          position: p.position,
          isStarting: true,
        });
      }
    }
    for (const pid of subIds) {
      const p = players.find((item) => item.id === pid);
      if (p) {
        entries.push({
          playerId: p.id,
          teamId: p.teamId ?? match.homeTeamId ?? '',
          shirtNumber: p.shirtNumber,
          position: p.position,
          isStarting: false,
        });
      }
    }
    try {
      await adminApi.saveMatchLineups(match.id, entries);
      onToast(`Đã lưu đội hình (${startingIds.length} đá chính, ${subIds.length} dự bị).`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể lưu đội hình.');
    }
  };

  return (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div className="filter-tabs">
          <button className={tab === 'PLAYERS' ? 'selected' : ''} onClick={() => setTab('PLAYERS')}>
            Cầu thủ ({players.length})
          </button>
          <button className={tab === 'STAFF' ? 'selected' : ''} onClick={() => setTab('STAFF')}>
            Ban huấn luyện ({staff.length})
          </button>
          <button className={tab === 'LINEUP' ? 'selected' : ''} onClick={() => setTab('LINEUP')}>
            Đội hình trận đấu
          </button>
        </div>

        {tab === 'PLAYERS' ? (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="toolbar-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên / số áo..."
              />
            </div>
            <select
              value={posFilter}
              onChange={(e) => setPosFilter(e.target.value as 'ALL' | AdminPlayerPosition)}
              style={{ padding: '7px 10px', borderRadius: 10, border: '1px solid #cbd5e1' }}
            >
              <option value="ALL">Tất cả vị trí</option>
              <option value="GK">Thủ môn</option>
              <option value="DF">Hậu vệ</option>
              <option value="MF">Tiền vệ</option>
              <option value="FW">Tiền đạo</option>
            </select>
            <button className="button button-primary button-small" onClick={() => openPlayerForm()}>
              <Plus size={15} /> Thêm cầu thủ
            </button>
          </div>
        ) : tab === 'STAFF' ? (
          <button className="button button-primary button-small" onClick={() => openStaffForm()}>
            <Plus size={15} /> Thêm BHL
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton-row"><span /><span /><span /></div>
        </div>
      ) : tab === 'PLAYERS' ? (
        filteredPlayers.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>SỐ ÁO</th>
                  <th>HỌ TÊN</th>
                  <th>VỊ TRÍ</th>
                  <th>QUỐC TỊCH</th>
                  <th>THỂ HÌNH</th>
                  <th>TRẠNG THÁI</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredPlayers.map((p) => (
                  <tr key={p.id}>
                    <td><strong>#{p.shirtNumber}</strong></td>
                    <td><strong>{p.fullName}</strong>
                      <small className="cell-sub">{p.dateOfBirth?.slice(0, 10) || 'Thiếu ngày sinh'}{!p.avatar && ' · Thiếu ảnh'}</small>
                    </td>
                    <td>{POS_LABELS[p.position]}</td>
                    <td>{p.nationality || 'Chưa nhập'}</td>
                    <td>
                      {p.height ? `${p.height} cm` : '—'} / {p.weight ? `${p.weight} kg` : '—'}
                    </td>
                    <td>
                      <span className={`status-badge ${p.status === 'ACTIVE' ? 'finished' : 'upcoming'}`}>
                        {STATUS_LABELS[p.status]}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-button" onClick={() => openPlayerForm(p)}>
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-button delete-action"
                          onClick={async () => {
                            if (!window.confirm(`Xóa cầu thủ ${p.fullName}?`)) return;
                            try {
                              await adminApi.deletePlayer(p);
                              await onReload();
                              onToast('Đã xóa cầu thủ.');
                            } catch (err) {
                              onToast(err instanceof Error ? err.message : 'Không thể xóa cầu thủ.');
                            }
                          }}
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
            <div className="empty-icon"><UsersRound size={22} /></div>
            <h3>Chưa có cầu thủ phù hợp</h3>
            <p>Thêm hồ sơ cầu thủ mới hoặc đổi bộ lọc tìm kiếm.</p>
          </div>
        )
      ) : tab === 'STAFF' ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>HỌ TÊN</th>
                <th>CHỨC VỤ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.fullName}</strong></td>
                  <td>{s.role}</td>
                  <td>
                    <div className="row-actions">
                      <button className="icon-button" onClick={() => openStaffForm(s)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-button delete-action"
                        onClick={async () => {
                          if (!window.confirm(`Xóa ${s.fullName}?`)) return;
                          try {
                            await adminApi.deleteStaff(s);
                            await onReload();
                            onToast('Đã xóa thành viên ban huấn luyện.');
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
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ padding: 20 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
            <label style={{ fontWeight: 600 }}>Chọn trận đấu:</label>
            <select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid #cbd5e1', minWidth: 280 }}
            >
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.homeTeam} vs {m.awayTeam} ({m.competition})
                </option>
              ))}
            </select>
            <button className="button button-primary button-small" onClick={() => void handleSaveLineup()}>
              <Check size={15} /> Lưu đội hình ({startingIds.length}/11 đá chính, {subIds.length} dự bị)
            </button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>SỐ ÁO</th>
                  <th>CẦU THỦ</th>
                  <th>VỊ TRÍ</th>
                  <th>CHỌN VAI TRÒ</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p) => {
                  const isStart = startingIds.includes(p.id);
                  const isSub = subIds.includes(p.id);
                  return (
                    <tr key={p.id}>
                      <td><strong>#{p.shirtNumber}</strong></td>
                      <td>{p.fullName}</td>
                      <td>{POS_LABELS[p.position]}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            className={`button button-small ${isStart ? 'button-primary' : 'button-outline'}`}
                            onClick={() => toggleLineupRole(p.id, 'START')}
                          >
                            Đá chính
                          </button>
                          <button
                            className={`button button-small ${isSub ? 'button-primary' : 'button-outline'}`}
                            onClick={() => toggleLineupRole(p.id, 'SUB')}
                          >
                            Dự bị
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {playerModalOpen ? (
        <div className="modal-backdrop" onMouseDown={() => setPlayerModalOpen(false)}>
          <section className="modal-card modal-wide" onMouseDown={(e) => e.stopPropagation()}>
            <header className="modal-header">
              <h2>{editingPlayer ? 'Chỉnh sửa cầu thủ' : 'Thêm cầu thủ mới'}</h2>
              <button className="icon-button" onClick={() => setPlayerModalOpen(false)}>
                <X size={19} />
              </button>
            </header>
            <form className="form-content" onSubmit={(e) => void submitPlayer(e)}>
              <div className="form-grid">
                <label className="form-field">
                  <span>Họ tên <i>*</i></span>
                  <input value={pName} onChange={(e) => setPName(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Số áo (1–99) <i>*</i></span>
                  <input type="number" min="1" max="99" value={pNumber} onChange={(e) => setPNumber(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Vị trí <i>*</i></span>
                  <select value={pPos} onChange={(e) => setPPos(e.target.value as AdminPlayerPosition)}>
                    <option value="GK">Thủ môn (GK)</option>
                    <option value="DF">Hậu vệ (DF)</option>
                    <option value="MF">Tiền vệ (MF)</option>
                    <option value="FW">Tiền đạo (FW)</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Trạng thái</span>
                  <select value={pStatus} onChange={(e) => setPStatus(e.target.value as AdminPlayerStatus)}>
                    <option value="ACTIVE">Đang thi đấu</option>
                    <option value="INJURED">Chấn thương</option>
                    <option value="SUSPENDED">Treo giò</option>
                    <option value="RETIRED">Giải nghệ</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Ngày sinh</span>
                  <input type="date" value={pDob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setPDob(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Quốc tịch</span>
                  <input value={pNationality} onChange={(e) => setPNationality(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Chiều cao (cm)</span>
                  <input type="number" min="1" max="300" step="any" value={pHeight} onChange={(e) => setPHeight(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Cân nặng (kg)</span>
                  <input type="number" min="1" max="300" step="any" value={pWeight} onChange={(e) => setPWeight(e.target.value)} />
                </label>
              </div>
              <label className="form-field">
                <span>Liên kết ảnh cầu thủ</span>
                <input type="url" placeholder="https://…" value={pAvatar} onChange={(e) => setPAvatar(e.target.value)} />
              </label>
              {pError ? <div className="inline-error">{pError}</div> : null}
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={() => setPlayerModalOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="button button-primary" disabled={saving}>
                  <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu cầu thủ'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {staffModalOpen ? (
        <div className="modal-backdrop" onMouseDown={() => setStaffModalOpen(false)}>
          <section className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
            <header className="modal-header">
              <h2>{editingStaff ? 'Chỉnh sửa BHL' : 'Thêm thành viên BHL'}</h2>
              <button className="icon-button" onClick={() => setStaffModalOpen(false)}>
                <X size={19} />
              </button>
            </header>
            <form className="form-content" onSubmit={(e) => void submitStaff(e)}>
              <label className="form-field">
                <span>Họ tên <i>*</i></span>
                <input value={sName} onChange={(e) => setSName(e.target.value)} />
              </label>
              <label className="form-field">
                <span>Chức vụ <i>*</i></span>
                <input value={sRole} onChange={(e) => setSRole(e.target.value)} placeholder="HLV trưởng, Trợ lý HLV..." />
              </label>
              <label className="form-field">
                <span>Liên kết ảnh</span>
                <input type="url" placeholder="https://…" value={staffAvatar} onChange={(e) => setStaffAvatar(e.target.value)} />
              </label>
              {sError ? <div className="inline-error">{sError}</div> : null}
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={() => setStaffModalOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="button button-primary" disabled={saving}>
                  <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  );
}
