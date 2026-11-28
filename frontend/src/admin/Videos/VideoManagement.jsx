import { useEffect, useState, useRef } from "react";
import AdminLayout from "../components/AdminLayout";
import API from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import { getImageUrl } from "../../utils/imageUrl";
import { SUBCATEGORY_MAP } from "../../data/subcategoryMap";
import "./VideoManagement.css";

const STATUS_META = {
  pending:  { bg:"#fef9c3", color:"#a16207", label:"Pending"  },
  approved: { bg:"#dcfce7", color:"#16a34a", label:"Approved" },
  rejected: { bg:"#fee2e2", color:"#dc2626", label:"Rejected" },
};

const inp = { padding:"9px 12px", border:"1px solid #e2e8f0", borderRadius:8, fontSize:14, outline:"none", width:"100%", boxSizing:"border-box", transition:"border-color 0.2s", background:"#f8fafc" };
const lbl = { fontSize:13, fontWeight:600, color:"#374151", display:"block", marginBottom:5 };

const BLANK = {
  title:"", description:"", category:"", subcategory:"",
  relatedProduct:"", buttonText:"Shop Now", buttonLink:"",
  startDate:"", endDate:"", isFeatured:false, isPublished:false, displayOrder:"0",
};

function UploadForm({ categories, products, onSuccess, onCancel, editing }) {
  const toast = useToast();
  const [form, setForm]       = useState(editing ? { ...editing, isFeatured:!!editing.isFeatured, isPublished:!!editing.isPublished } : BLANK);
  const [videoFile, setVideo] = useState(null);
  const [thumbFile, setThumb] = useState(null);
  const [videoPreview, setVP] = useState(null);
  const [thumbPreview, setTP] = useState(editing?.thumbnailUrl || null);
  const [uploading,     setUpl]      = useState(false);
  const [progress,      setProg]     = useState(0);
  const [durationError, setDurErr]   = useState("");
  const progRef = useRef(null);

  const MAX_DURATION = 90; // seconds

  const subcategories = form.category ? (SUBCATEGORY_MAP[form.category] || []) : [];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "category") setForm(f => ({ ...f, category: value, subcategory: "" }));
    else setForm(f => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const handleVideo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 200 * 1024 * 1024) { toast.error("Video must be under 200 MB"); return; }

    // Client-side duration check using an offscreen video element
    const objectUrl = URL.createObjectURL(f);
    const tempVideo = document.createElement("video");
    tempVideo.preload = "metadata";
    tempVideo.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      if (tempVideo.duration > MAX_DURATION) {
        const over = Math.ceil(tempVideo.duration - MAX_DURATION);
        setDurErr(
          `Video is ${Math.ceil(tempVideo.duration)}s long — exceeds the 1 min 30 sec (90s) limit by ${over}s. Please trim or choose a shorter clip.`
        );
        setVideo(null);
        setVP(null);
        e.target.value = "";
      } else {
        setDurErr("");
        setVideo(f);
        setVP(URL.createObjectURL(f));
      }
    };
    tempVideo.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      // Can't read metadata — allow upload; backend will enforce duration
      setDurErr("");
      setVideo(f);
      setVP(URL.createObjectURL(f));
    };
    tempVideo.src = objectUrl;
  };

  const handleThumb = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setThumb(f);
    setTP(URL.createObjectURL(f));
  };

  // Fake progress bar during upload
  const startProgress = () => {
    setProg(0);
    progRef.current = setInterval(() => {
      setProg(p => { if (p >= 90) { clearInterval(progRef.current); return 90; } return p + 5; });
    }, 400);
  };
  const finishProgress = () => {
    clearInterval(progRef.current);
    setProg(100);
    setTimeout(() => setProg(0), 1000);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!editing && !videoFile) { toast.warning("Please select a video file"); return; }
    if (!form.title.trim()) { toast.warning("Title is required"); return; }

    const fd = new FormData();
    Object.keys(form).forEach(k => {
      if (form[k] !== null && form[k] !== "") fd.append(k, form[k]);
    });
    if (videoFile) fd.append("video",     videoFile);
    if (thumbFile) fd.append("thumbnail", thumbFile);

    setUpl(true);
    startProgress();
    try {
      if (editing) {
        await API.put(`/videos/${editing._id}`, fd, { headers:{ "Content-Type":"multipart/form-data" } });
        toast.success("Video updated");
      } else {
        await API.post("/videos", fd, { headers:{ "Content-Type":"multipart/form-data" } });
        toast.success("Video uploaded successfully");
      }
      finishProgress();
      onSuccess();
    } catch (err) {
      finishProgress();
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUpl(false);
    }
  };

  return (
    <div className="vm-form-card">
      <div className="vm-form-header">
        <h3>{editing ? "✏️ Edit Video" : "📹 Upload Promotional Video"}</h3>
        <button className="vm-close-btn" onClick={onCancel}>✕</button>
      </div>
      <form onSubmit={submit} className="vm-form">

        <div className="vm-form-grid">
          <div style={{ gridColumn:"1/-1" }}>
            <label style={lbl}>Video Title *</label>
            <input name="title" value={form.title} onChange={handleChange} placeholder="e.g. Samsung Galaxy S24 Launch" style={inp} required />
          </div>

          <div style={{ gridColumn:"1/-1" }}>
            <label style={lbl}>Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows="3" placeholder="Promotional description…" style={{ ...inp, resize:"vertical" }} />
          </div>

          {/* Video File */}
          {!editing && (
            <div style={{ gridColumn:"1/-1" }}>
              <label style={lbl}>Video File * (MP4 / WebM, max 200 MB, max 1 min 30 sec)</label>
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleVideo} style={{ ...inp, background:"#f1f5f9", cursor:"pointer", padding:10 }} required={!editing} />
              {durationError && (
                <div style={{ marginTop:6, padding:"8px 12px", background:"#fee2e2", border:"1px solid #fca5a5", borderRadius:6, color:"#dc2626", fontSize:13, display:"flex", alignItems:"flex-start", gap:6 }}>
                  <span>⚠️</span>
                  <span>{durationError}</span>
                </div>
              )}
              {!durationError && videoPreview && (
                <video src={videoPreview} controls muted style={{ marginTop:8, width:"100%", maxHeight:200, borderRadius:8, background:"#000" }} />
              )}
            </div>
          )}

          {/* Thumbnail */}
          <div style={{ gridColumn:"1/-1" }}>
            <label style={lbl}>Thumbnail Image {editing ? "(leave blank to keep current)" : "(recommended)"}</label>
            <input type="file" accept="image/*" onChange={handleThumb} style={{ ...inp, background:"#f1f5f9", cursor:"pointer", padding:10 }} />
            {thumbPreview && (
              <img src={thumbPreview} alt="thumb" style={{ marginTop:8, height:120, objectFit:"cover", borderRadius:8, border:"1px solid #e2e8f0" }} />
            )}
          </div>

          {/* Category + Subcategory */}
          <div>
            <label style={lbl}>Category</label>
            <select name="category" value={form.category} onChange={handleChange} style={inp}>
              <option value="">— None —</option>
              {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={lbl}>Subcategory</label>
            <select name="subcategory" value={form.subcategory} onChange={handleChange} style={inp} disabled={subcategories.length === 0}>
              <option value="">— None —</option>
              {subcategories.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Related product */}
          <div>
            <label style={lbl}>Related Product</label>
            <select name="relatedProduct" value={form.relatedProduct || ""} onChange={handleChange} style={inp}>
              <option value="">— None —</option>
              {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </div>

          {/* Button */}
          <div>
            <label style={lbl}>Button Text</label>
            <input name="buttonText" value={form.buttonText} onChange={handleChange} placeholder="Shop Now" style={inp} />
          </div>
          <div style={{ gridColumn:"1/-1" }}>
            <label style={lbl}>Button Link (URL or /path)</label>
            <input name="buttonLink" value={form.buttonLink} onChange={handleChange} placeholder="e.g. /products?category=Smartphones" style={inp} />
          </div>

          {/* Dates */}
          <div>
            <label style={lbl}>Start Date (optional)</label>
            <input type="datetime-local" name="startDate" value={form.startDate} onChange={handleChange} style={inp} />
          </div>
          <div>
            <label style={lbl}>End Date (optional)</label>
            <input type="datetime-local" name="endDate" value={form.endDate} onChange={handleChange} style={inp} />
          </div>

          <div>
            <label style={lbl}>Display Order</label>
            <input type="number" name="displayOrder" value={form.displayOrder} onChange={handleChange} min="0" style={inp} />
          </div>
        </div>

        <div className="vm-form-checks">
          <label className="vm-check-label">
            <input type="checkbox" name="isFeatured" checked={!!form.isFeatured} onChange={handleChange} />
            ⭐ Featured (shows on homepage)
          </label>
          <label className="vm-check-label">
            <input type="checkbox" name="isPublished" checked={!!form.isPublished} onChange={handleChange} />
            🌐 Publish immediately
          </label>
        </div>

        {/* Progress bar */}
        {uploading && (
          <div className="vm-progress-wrap">
            <div className="vm-progress-bar" style={{ width:`${progress}%` }} />
            <span className="vm-progress-label">{progress < 100 ? `Uploading… ${progress}%` : "Processing…"}</span>
          </div>
        )}

        <div style={{ display:"flex", gap:10, marginTop:8 }}>
          <button type="submit" className="vm-submit-btn" disabled={uploading || !!durationError}>
            {uploading ? "Uploading…" : editing ? "Update Video" : "Upload Video"}
          </button>
          <button type="button" className="vm-cancel-btn" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export default function VideoManagement() {
  const toast = useToast();
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = ["SuperAdmin","Admin","InventoryManager","super_admin","admin","owner"].includes(currentUser.role);

  const [tab,       setTab]      = useState("all");
  const [videos,    setVideos]   = useState([]);
  const [stats,     setStats]    = useState({});
  const [categories,setCats]     = useState([]);
  const [products,  setProd]     = useState([]);
  const [loading,   setLoading]  = useState(true);
  const [showForm,  setShowForm] = useState(false);
  const [editing,   setEditing]  = useState(null);
  const [preview,   setPreview]  = useState(null);
  const [rejectModal, setRM]     = useState(null);
  const [rejectReason, setRR]    = useState("");

  useEffect(() => { fetchData(); }, [tab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab === "published")   params.set("status",   "published");
      if (tab === "unpublished") params.set("status",   "unpublished");
      if (tab === "pending")     params.set("approval", "pending");
      if (tab === "expired")     params.set("expired",  "true");

      const [vRes, sRes, cRes, pRes] = await Promise.all([
        API.get(`/videos/admin/all?${params}`),
        API.get("/videos/admin/stats"),
        API.get("/categories"),
        API.get("/products"),
      ]);
      setVideos(vRes.data.videos || []);
      setStats(sRes.data.stats  || {});
      setCats(cRes.data         || []);
      setProd((pRes.data.products || pRes.data || []).slice(0,200));
    } catch (err) {
      toast.error("Failed to load videos");
    } finally {
      setLoading(false);
    }
  };

  const doApprove = async (id) => {
    try { await API.patch(`/videos/${id}/approve`); toast.success("Approved"); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };
  const doReject = async () => {
    if (!rejectReason.trim()) { toast.warning("Reason required"); return; }
    try { await API.patch(`/videos/${rejectModal}/reject`, { reason: rejectReason }); toast.success("Rejected"); setRM(null); setRR(""); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };
  const doTogglePublish = async (v) => {
    try { await API.patch(`/videos/${v._id}/status`, { isPublished: !v.isPublished }); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };
  const doToggleFeatured = async (v) => {
    try { await API.patch(`/videos/${v._id}/featured`, { isFeatured: !v.isFeatured }); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };
  const doDelete = async (v) => {
    if (!window.confirm(`Delete "${v.title}"?`)) return;
    try { await API.delete(`/videos/${v._id}`); toast.success("Deleted"); fetchData(); }
    catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };

  const TABS = [
    { key:"all",         label:"All",         count: stats.total      || 0 },
    { key:"pending",     label:"Pending",      count: stats.pending    || 0 },
    { key:"published",   label:"Published",    count: stats.published  || 0 },
    { key:"unpublished", label:"Unpublished",  count: null             },
    { key:"expired",     label:"Expired",      count: stats.expired    || 0 },
  ];

  return (
    <AdminLayout>
      <div className="vm-page">

        {/* Header */}
        <div className="vm-header">
          <div>
            <h1 className="vm-title">📹 Video Management</h1>
            <p className="vm-sub">Upload and manage promotional videos</p>
          </div>
          <button className="vm-upload-btn" onClick={() => { setEditing(null); setShowForm(true); }}>
            + Upload Video
          </button>
        </div>

        {/* Stats */}
        <div className="vm-stats-grid">
          {[
            { label:"Total",     value:stats.total     || 0, icon:"🎬", color:"#2563eb" },
            { label:"Published", value:stats.published || 0, icon:"🌐", color:"#16a34a" },
            { label:"Pending",   value:stats.pending   || 0, icon:"⏳", color:"#f59e0b" },
            { label:"Featured",  value:stats.featured  || 0, icon:"⭐", color:"#7c3aed" },
            { label:"Expired",   value:stats.expired   || 0, icon:"🕐", color:"#dc2626" },
          ].map(s => (
            <div key={s.label} className="vm-stat-card" style={{ borderTop:`3px solid ${s.color}` }}>
              <div className="vm-stat-row">
                <span className="vm-stat-icon" style={{ background:`${s.color}18`, color:s.color }}>{s.icon}</span>
                <span className="vm-stat-value" style={{ color:s.color }}>{s.value}</span>
              </div>
              <div className="vm-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Upload form */}
        {showForm && (
          <UploadForm
            categories={categories}
            products={products}
            editing={editing}
            onSuccess={() => { setShowForm(false); setEditing(null); fetchData(); }}
            onCancel={() => { setShowForm(false); setEditing(null); }}
          />
        )}

        {/* Tabs */}
        <div className="vm-tabs">
          {TABS.map(t => (
            <button key={t.key} className={`vm-tab ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}>
              {t.label}
              {t.count !== null && <span className="vm-tab-count">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* Video list */}
        <div className="vm-content">
          {loading ? (
            <div className="vm-loading"><div className="vm-spinner" /> Loading videos…</div>
          ) : videos.length === 0 ? (
            <div className="vm-empty">
              <div style={{ fontSize:48, marginBottom:12 }}>🎬</div>
              <p>No videos yet. Upload your first promotional video.</p>
            </div>
          ) : (
            <div className="vm-list">
              {videos.map(v => {
                const sm = STATUS_META[v.approvalStatus] || STATUS_META.pending;
                return (
                  <div key={v._id} className="vm-card">
                    {/* Thumbnail */}
                    <div className="vm-card-thumb" onClick={() => setPreview(v)}>
                      {v.thumbnailUrl ? (
                        <img src={v.thumbnailUrl} alt={v.title} />
                      ) : (
                        <div className="vm-card-no-thumb">🎬</div>
                      )}
                      <div className="vm-card-play">▶</div>
                    </div>

                    {/* Info */}
                    <div className="vm-card-body">
                      <div className="vm-card-top">
                        <div>
                          <div className="vm-card-title">{v.title}</div>
                          <div className="vm-card-meta">
                            {v.category && <span>{v.category}</span>}
                            {v.subcategory && <> › <span>{v.subcategory}</span></>}
                            {v.uploadedBy && <span className="vm-uploader"> · {v.uploadedBy.name}</span>}
                          </div>
                        </div>
                        <div className="vm-card-badges">
                          <span className="vm-status-badge" style={{ background:sm.bg, color:sm.color }}>{sm.label}</span>
                          {v.isPublished && <span className="vm-pub-badge">🌐 Live</span>}
                          {v.isFeatured  && <span className="vm-feat-badge">⭐ Featured</span>}
                        </div>
                      </div>

                      {v.description && <p className="vm-card-desc">{v.description}</p>}

                      <div className="vm-card-dates">
                        {v.startDate && <span>📅 From: {new Date(v.startDate).toLocaleDateString()}</span>}
                        {v.endDate   && <span>🕐 Until: {new Date(v.endDate).toLocaleDateString()}</span>}
                        <span>👁 {v.views || 0} views</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="vm-card-actions">
                      <button className="vm-act edit" title="Edit" onClick={() => { setEditing(v); setShowForm(true); }}>✏️</button>
                      <button className="vm-act preview" title="Preview" onClick={() => setPreview(v)}>▶</button>
                      {isAdmin && v.approvalStatus === "pending" && (
                        <>
                          <button className="vm-act approve" title="Approve" onClick={() => doApprove(v._id)}>✓</button>
                          <button className="vm-act reject"  title="Reject"  onClick={() => { setRM(v._id); setRR(""); }}>✗</button>
                        </>
                      )}
                      {isAdmin && (
                        <>
                          <button className={`vm-act ${v.isPublished ? "unpub" : "pub"}`}
                            title={v.isPublished ? "Unpublish" : "Publish"}
                            onClick={() => doTogglePublish(v)}>
                            {v.isPublished ? "⏸" : "🌐"}
                          </button>
                          <button className={`vm-act ${v.isFeatured ? "unfeat" : "feat"}`}
                            title={v.isFeatured ? "Unfeature" : "Feature"}
                            onClick={() => doToggleFeatured(v)}>
                            {v.isFeatured ? "★" : "☆"}
                          </button>
                        </>
                      )}
                      <button className="vm-act del" title="Delete" onClick={() => doDelete(v)}>🗑</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {rejectModal && (
        <div className="vm-overlay" onClick={() => setRM(null)}>
          <div className="vm-modal" onClick={e => e.stopPropagation()}>
            <div className="vm-modal-header">
              <h3 style={{ color:"#dc2626" }}>Reject Video</h3>
              <button className="vm-modal-close" onClick={() => setRM(null)}>✕</button>
            </div>
            <div className="vm-modal-body">
              <p style={{ fontSize:14, color:"#64748b", marginBottom:10 }}>Provide a reason for rejection:</p>
              <textarea rows="3" style={{ ...inp, resize:"none" }} placeholder="e.g. Poor video quality…" value={rejectReason} onChange={e => setRR(e.target.value)} />
              <div style={{ display:"flex", gap:10, marginTop:12 }}>
                <button onClick={doReject} style={{ flex:1, padding:10, background:"#dc2626", color:"white", border:"none", borderRadius:8, fontWeight:700, cursor:"pointer" }}>Reject</button>
                <button onClick={() => setRM(null)} style={{ flex:1, padding:10, background:"#f1f5f9", color:"#475569", border:"none", borderRadius:8, fontWeight:700, cursor:"pointer" }}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video preview modal */}
      {preview && (
        <div className="vm-overlay" onClick={() => setPreview(null)}>
          <div className="vm-preview-modal" onClick={e => e.stopPropagation()}>
            <button className="vm-modal-close vm-preview-close" onClick={() => setPreview(null)}>✕</button>
            <video
              src={preview.videoUrl}
              poster={preview.thumbnailUrl || undefined}
              controls
              style={{ width:"100%", borderRadius:12, display:"block", maxHeight:"70vh" }}
            />
            <div style={{ padding:"14px 4px 0", color:"white" }}>
              <div style={{ fontWeight:800, fontSize:16 }}>{preview.title}</div>
              {preview.description && <p style={{ fontSize:13, color:"rgba(255,255,255,0.75)", marginTop:4 }}>{preview.description}</p>}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
