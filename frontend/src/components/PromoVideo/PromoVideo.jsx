/**
 * PromoVideo — Homepage promotional video section.
 * Shows the currently featured approved video.
 * Falls back to a promotional banner if no featured video exists.
 */
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/axios";
import "./PromoVideo.css";

export default function PromoVideo() {
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const [video,    setVideo]   = useState(null);
  const [loading,  setLoading] = useState(true);
  const [playing,  setPlaying] = useState(false);
  const [error,    setError]   = useState(false);

  useEffect(() => {
    API.get("/videos/featured")
      .then(res => setVideo(res.data.video || null))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const handlePlay = () => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
      setPlaying(true);
    }
  };

  const handleShopNow = () => {
    if (!video) return;
    if (video.buttonLink) {
      if (video.buttonLink.startsWith("http")) window.open(video.buttonLink, "_blank");
      else navigate(video.buttonLink);
    } else if (video.relatedProduct?._id) {
      navigate(`/product/${video.relatedProduct._id}`);
    } else if (video.category) {
      navigate(`/products?category=${encodeURIComponent(video.category)}`);
    } else {
      navigate("/products");
    }
  };

  if (loading) {
    return (
      <section className="pv-section">
        <div className="pv-skeleton">
          <div className="pv-skeleton-left" />
          <div className="pv-skeleton-right">
            <div className="pv-skel-line tall" />
            <div className="pv-skel-line" />
            <div className="pv-skel-line short" />
            <div className="pv-skel-btn" />
          </div>
        </div>
      </section>
    );
  }

  /* ── Fallback promotional banner ── */
  if (!video || error) {
    return (
      <section className="pv-section">
        <div className="pv-fallback-banner">
          <div className="pv-fallback-left">
            <span className="pv-fallback-tag">🔥 LIMITED TIME</span>
            <h2 className="pv-fallback-title">
              Big Deals on <span>Latest Tech</span>
            </h2>
            <p className="pv-fallback-desc">
              Shop smartphones, laptops, gaming gear and more — with free delivery on orders over ETB 5,000.
            </p>
            <button className="pv-shop-btn" onClick={() => navigate("/products")}>
              Shop All Products →
            </button>
          </div>
          <div className="pv-fallback-icons">
            {["💻","📱","🎮","🎧","📷","⌚"].map((icon, i) => (
              <span key={i} className="pv-fallback-icon" style={{ animationDelay:`${i * 0.3}s` }}>{icon}</span>
            ))}
          </div>
        </div>
      </section>
    );
  }

  /* ── Featured video ── */
  return (
    <section className="pv-section">
      <div className="pv-container">

        {/* Video player */}
        <div className="pv-player-wrap">
          {playing ? (
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.thumbnailUrl || undefined}
              controls
              playsInline
              autoPlay
              muted={false}
              className="pv-video"
            />
          ) : (
            <div className="pv-thumbnail" onClick={handlePlay}>
              {video.thumbnailUrl ? (
                <img src={video.thumbnailUrl} alt={video.title} className="pv-thumb-img" loading="lazy" />
              ) : (
                <div className="pv-thumb-fallback">🎬</div>
              )}
              <button className="pv-play-btn" aria-label="Play video">
                <span className="pv-play-icon">▶</span>
              </button>
              <div className="pv-thumb-overlay" />
            </div>
          )}
        </div>

        {/* Info panel */}
        <div className="pv-info">
          {video.category && (
            <span className="pv-category-tag">
              {video.subcategory ? `${video.category} › ${video.subcategory}` : video.category}
            </span>
          )}

          <h2 className="pv-title">{video.title}</h2>

          {video.description && (
            <p className="pv-desc">{video.description}</p>
          )}

          {video.relatedProduct && (
            <div className="pv-product-preview">
              {video.relatedProduct.images?.[0] && (
                <img src={video.relatedProduct.images[0]} alt={video.relatedProduct.name} className="pv-prod-img" />
              )}
              <div>
                <div className="pv-prod-name">{video.relatedProduct.name}</div>
                <div className="pv-prod-price">
                  {Number(video.relatedProduct.price || 0).toLocaleString()} ETB
                </div>
              </div>
            </div>
          )}

          <div className="pv-cta-row">
            <button className="pv-shop-btn" onClick={handleShopNow}>
              {video.buttonText || "Shop Now"} →
            </button>
            {!playing && (
              <button className="pv-watch-btn" onClick={handlePlay}>
                ▶ Watch Video
              </button>
            )}
            <button className="pv-promo-link" onClick={() => navigate("/promotions")}>
              View All Promos
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
