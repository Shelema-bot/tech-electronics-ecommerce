import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/axios";
import "./Promotions.css";

export default function Promotions() {
  const navigate = useNavigate();

  const [videos,   setVideos]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(false);
  const [page,     setPage]     = useState(1);
  const [total,    setTotal]    = useState(0);
  const [playing,  setPlaying]  = useState(null);  // _id of currently playing video
  const [category, setCategory] = useState("");
  const [categories, setCats]   = useState([]);

  const LIMIT = 9;

  useEffect(() => {
    API.get("/categories")
      .then(res => setCats(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: LIMIT });
    if (category) params.set("category", category);

    API.get(`/videos?${params}`)
      .then(res => {
        setVideos(res.data.videos || []);
        setTotal(res.data.total  || 0);
        setError(false);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [page, category]);

  const handleShopNow = (v) => {
    if (v.buttonLink) {
      if (v.buttonLink.startsWith("http")) window.open(v.buttonLink, "_blank");
      else navigate(v.buttonLink);
    } else if (v.relatedProduct?._id) {
      navigate(`/product/${v.relatedProduct._id}`);
    } else if (v.category) {
      navigate(`/products?category=${encodeURIComponent(v.category)}`);
    } else {
      navigate("/products");
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="promo-page">

      {/* Header */}
      <div className="promo-hero">
        <div className="promo-hero-inner">
          <span className="promo-hero-tag">🎬 PROMOTIONS</span>
          <h1 className="promo-hero-title">Latest Deals &amp; Promotions</h1>
          <p className="promo-hero-sub">
            Watch our latest product videos, unboxings, and exclusive promotional offers.
          </p>
        </div>
      </div>

      {/* Category filter */}
      <div className="promo-filter-bar">
        <div className="promo-filter-inner">
          <span className="promo-filter-label">Filter by:</span>
          <div className="promo-filter-chips">
            <button className={`promo-chip ${!category ? "active" : ""}`} onClick={() => { setCategory(""); setPage(1); }}>
              All
            </button>
            {categories.map(c => (
              <button
                key={c._id}
                className={`promo-chip ${category === c.name ? "active" : ""}`}
                onClick={() => { setCategory(c.name); setPage(1); }}
              >
                {c.name}
              </button>
            ))}
          </div>
          <span className="promo-total">{total} video{total !== 1 ? "s" : ""}</span>
        </div>
      </div>

      {/* Content */}
      <div className="promo-content">

        {loading ? (
          <div className="promo-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="promo-skeleton-card">
                <div className="promo-skel-thumb" />
                <div className="promo-skel-body">
                  <div className="promo-skel-line tall" />
                  <div className="promo-skel-line" />
                  <div className="promo-skel-line short" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="promo-error">
            <div style={{ fontSize:48, marginBottom:12 }}>⚠️</div>
            <h3>Failed to load promotions</h3>
            <p>Please try again later.</p>
            <button className="promo-retry-btn" onClick={() => setPage(1)}>Retry</button>
          </div>
        ) : videos.length === 0 ? (
          <div className="promo-empty">
            <div style={{ fontSize:60, marginBottom:16 }}>🎬</div>
            <h3>No promotions available</h3>
            <p>{category ? `No videos in the "${category}" category yet.` : "Check back soon for exciting deals!"}</p>
            <button className="promo-shop-btn" onClick={() => navigate("/products")}>Browse Products</button>
          </div>
        ) : (
          <>
            <div className="promo-grid">
              {videos.map(v => (
                <div key={v._id} className={`promo-card ${v.isFeatured ? "featured" : ""}`}>
                  {v.isFeatured && <div className="promo-featured-ribbon">⭐ Featured</div>}

                  {/* Thumbnail / player */}
                  <div className="promo-card-thumb">
                    {playing === v._id ? (
                      <video
                        src={v.videoUrl}
                        poster={v.thumbnailUrl || undefined}
                        controls playsInline autoPlay
                        className="promo-card-video"
                        onEnded={() => setPlaying(null)}
                      />
                    ) : (
                      <>
                        {v.thumbnailUrl ? (
                          <img src={v.thumbnailUrl} alt={v.title} className="promo-card-img" loading="lazy" />
                        ) : (
                          <div className="promo-card-no-thumb">🎬</div>
                        )}
                        <button className="promo-card-play" onClick={() => setPlaying(v._id)} aria-label="Play video">
                          <span>▶</span>
                        </button>
                        <div className="promo-card-overlay" />
                      </>
                    )}
                  </div>

                  {/* Info */}
                  <div className="promo-card-body">
                    {v.category && (
                      <span className="promo-card-cat">
                        {v.subcategory ? `${v.category} › ${v.subcategory}` : v.category}
                      </span>
                    )}

                    <h3 className="promo-card-title">{v.title}</h3>

                    {v.description && (
                      <p className="promo-card-desc">{v.description}</p>
                    )}

                    {v.relatedProduct && (
                      <div className="promo-card-product">
                        {v.relatedProduct.images?.[0] && (
                          <img src={v.relatedProduct.images[0]} alt={v.relatedProduct.name} className="promo-prod-img" />
                        )}
                        <div>
                          <div className="promo-prod-name">{v.relatedProduct.name}</div>
                          <div className="promo-prod-price">
                            {Number(v.relatedProduct.price || 0).toLocaleString()} ETB
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Dates */}
                    {v.endDate && new Date(v.endDate) > new Date() && (
                      <div className="promo-card-expires">
                        🕐 Expires: {new Date(v.endDate).toLocaleDateString("en-US",{ month:"short", day:"numeric", year:"numeric" })}
                      </div>
                    )}

                    <div className="promo-card-actions">
                      <button className="promo-shop-btn" onClick={() => handleShopNow(v)}>
                        {v.buttonText || "Shop Now"}
                      </button>
                      {playing !== v._id && (
                        <button className="promo-watch-btn" onClick={() => setPlaying(v._id)}>
                          ▶ Watch
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="promo-pagination">
                <button
                  className="promo-page-btn"
                  disabled={page <= 1}
                  onClick={() => { setPage(p => p-1); window.scrollTo({ top:300, behavior:"smooth" }); }}
                >
                  ← Prev
                </button>
                <span className="promo-page-info">Page {page} of {totalPages}</span>
                <button
                  className="promo-page-btn"
                  disabled={page >= totalPages}
                  onClick={() => { setPage(p => p+1); window.scrollTo({ top:300, behavior:"smooth" }); }}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
