import { useState, useEffect, useRef } from "react";
import "./CategoryCard.css";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import API from "../../api/axios";
import { SUBCATEGORY_MAP } from "../../data/subcategoryMap";

import laptopImg     from "../../assets/category/laptops.jpg";
import smartphoneImg from "../../assets/category/smartphones.jpg";
import gamingImg     from "../../assets/category/gaming.jpg";
import networkImg    from "../../assets/category/network.jpg";
import accessoryImg  from "../../assets/category/smart-accessories.jpg";
import watchImg      from "../../assets/category/smart-watch.jpg";
import headphoneImg  from "../../assets/category/headphones.jpg";
import tabletImg     from "../../assets/category/tablets.jpg";
import droneImg      from "../../assets/category/drones.jpg";
import printerImg    from "../../assets/category/printers.jpg";
import smarthomeImg  from "../../assets/category/smart-home.jpg";
import cameraImg     from "../../assets/category/cameras.jpg";

export const CAT_IMAGE_MAP = {
  Laptops:              laptopImg,
  Smartphones:          smartphoneImg,
  Gaming:               gamingImg,
  Network:              networkImg,
  "Smart Accessories":  accessoryImg,
  "Smart Watch":        watchImg,
  "Headphones & Audio": headphoneImg,
  Tablets:              tabletImg,
  Drones:               droneImg,
  "Printers & Scanners":printerImg,
  "Smart Home":         smarthomeImg,
  Cameras:              cameraImg,
};

const CAT_ICON = {
  Laptops:"💻", Smartphones:"📱", Gaming:"🎮", Network:"🌐",
  "Smart Accessories":"🔌", "Smart Watch":"⌚", "Headphones & Audio":"🎧",
  Tablets:"📟", Drones:"🚁", "Printers & Scanners":"🖨️",
  "Smart Home":"🏠", Cameras:"📷",
};

const CATEGORIES = [
  "Laptops","Smartphones","Gaming","Headphones & Audio","Smart Watch",
  "Tablets","Smart Accessories","Cameras","Network","Drones",
  "Smart Home","Printers & Scanners",
];

function CategoryCard() {
  const navigate     = useNavigate();
  const { t }        = useTranslation();
  const drawerRef    = useRef(null);

  const [products,        setProducts]        = useState([]);
  const [openCategory,    setOpenCategory]    = useState(null);  // which cat drawer is open
  const [drawerSubcats,   setDrawerSubcats]   = useState([]);
  const [drawerLoading,   setDrawerLoading]   = useState(false);

  /* ── Load all products once for price preview ── */
  useEffect(() => {
    API.get("/products")
      .then(res => setProducts(Array.isArray(res.data) ? res.data : res.data?.products || []))
      .catch(() => setProducts([]));
  }, []);

  /* ── Close drawer on outside click ── */
  useEffect(() => {
    const handler = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) {
        setOpenCategory(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* ── Open drawer: load subcategories from map first, then enrich from API ── */
  const handleCategoryClick = async (catName) => {
    if (openCategory === catName) {
      setOpenCategory(null);
      return;
    }
    setOpenCategory(catName);

    // Use local map for instant display
    const localSubs = SUBCATEGORY_MAP[catName] || [];
    setDrawerSubcats(localSubs);

    // Also fetch live from API to pick up any dynamically added subcategories
    setDrawerLoading(true);
    try {
      const res = await API.get(`/products/subcategories/${encodeURIComponent(catName)}`);
      const apiSubs = res.data?.subcategories || [];
      // Merge: start with local map order, add any extra from API
      const merged = [...new Set([...localSubs, ...apiSubs])];
      setDrawerSubcats(merged);
    } catch {
      /* keep local map */
    } finally {
      setDrawerLoading(false);
    }
  };

  const goSubcategory = (catName, subName, e) => {
    e.stopPropagation();
    setOpenCategory(null);
    navigate(`/products?category=${encodeURIComponent(catName)}&subcategory=${encodeURIComponent(subName)}`);
  };

  const goCategory = (catName, e) => {
    e.stopPropagation();
    setOpenCategory(null);
    navigate(`/products?category=${encodeURIComponent(catName)}`);
  };

  return (
    <section className="category-section">
      <div className="category-section-header">
        <span className="category-badge">⚡ {t("nav.categories", "Categories")}</span>
        <h2 className="category-title">{t("product.shopByCategory", "Shop By Category")}</h2>
        <p className="category-subtitle">
          {t("product.browseCategories", "Browse {{count}} categories of latest tech", { count: CATEGORIES.length })}
        </p>
      </div>

      <div className="category-container">
        {CATEGORIES.map((catName) => {
          const catImg    = CAT_IMAGE_MAP[catName] || laptopImg;
          const icon      = CAT_ICON[catName] || "📦";
          const isOpen    = openCategory === catName;

          const catProducts = products.filter(p =>
            String(p.category || "").trim().toLowerCase() === catName.toLowerCase()
          );
          const topProd = catProducts[0];

          return (
            <div
              key={catName}
              className={`category-card ${isOpen ? "is-open" : ""}`}
              onClick={() => handleCategoryClick(catName)}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === "Enter" && handleCategoryClick(catName)}
              aria-expanded={isOpen}
            >
              {/* Card content */}
              <div className="category-image-wrap">
                <img src={catImg} alt={catName} loading="lazy" className="category-img"
                  onError={e => { e.currentTarget.src = laptopImg; }} />
                <div className="category-img-shine" />
              </div>

              <h3 className="category-name">{catName}</h3>

              {topProd ? (
                <div className="category-preview-pill">
                  <span className="cat-preview-label">{topProd.name}</span>
                  <span className="cat-preview-price">
                    {Number(topProd.discountPrice || topProd.price).toLocaleString()} ETB
                  </span>
                </div>
              ) : (
                <span className="category-explore-link">{t("hero.shopNow", "Shop Now")} ›</span>
              )}

              {/* Open indicator */}
              <span className={`cat-open-arrow ${isOpen ? "open" : ""}`}>‹</span>
            </div>
          );
        })}
      </div>

      {/* ── Subcategory Drawer ── */}
      {openCategory && (
        <div className="cat-drawer" ref={drawerRef}>
          <div className="cat-drawer-inner">

            {/* Drawer header */}
            <div className="cat-drawer-header">
              <span className="cat-drawer-icon">{CAT_ICON[openCategory]}</span>
              <div>
                <div className="cat-drawer-title">{openCategory}</div>
                <div className="cat-drawer-sub">Choose a subcategory or browse all</div>
              </div>
              <button className="cat-drawer-close" onClick={() => setOpenCategory(null)} aria-label="Close">✕</button>
            </div>

            <div className="cat-drawer-body">
              {/* Browse All shortcut */}
              <button
                className="cat-drawer-all-btn"
                onClick={e => goCategory(openCategory, e)}
              >
                🛍️ All {openCategory} →
              </button>

              {/* Subcategory chips */}
              {drawerLoading ? (
                <div className="cat-drawer-loading">
                  <span className="cat-drawer-spinner" /> Loading…
                </div>
              ) : (
                <div className="cat-drawer-chips">
                  {drawerSubcats.map(sub => {
                    // Count products in this subcategory
                    const count = products.filter(p =>
                      String(p.category || "").toLowerCase() === openCategory.toLowerCase() &&
                      String(p.subcategory || "").toLowerCase() === sub.toLowerCase()
                    ).length;

                    return (
                      <button
                        key={sub}
                        className="cat-drawer-chip"
                        onClick={e => goSubcategory(openCategory, sub, e)}
                      >
                        <span className="cat-chip-name">{sub}</span>
                        {count > 0 && (
                          <span className="cat-chip-count">{count}</span>
                        )}
                        <span className="cat-chip-arrow">›</span>
                      </button>
                    );
                  })}
                  {drawerSubcats.length === 0 && !drawerLoading && (
                    <span style={{ color:"#94a3b8", fontSize:14 }}>No subcategories yet</span>
                  )}
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </section>
  );
}

export default CategoryCard;
