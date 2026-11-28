import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/axios";
import AdminLayout from "../components/AdminLayout";
import { useToast } from "../../context/ToastContext";
import { SUBCATEGORY_MAP } from "../../data/subcategoryMap";
import "./AddProduct.css";

function AddProduct() {
  const navigate = useNavigate();
  const toast    = useToast();

  const [images,     setImages]     = useState([]);
  const [preview,    setPreview]    = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [product, setProduct] = useState({
    name:"", category:"", subcategory:"", brand:"",
    description:"", price:"", originalPrice:"", discountPrice:"", stock:"",
  });

  useEffect(() => {
    API.get("/categories")
      .then(res => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  /* When category changes, reset subcategory */
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "category") {
      setProduct(p => ({ ...p, category: value, subcategory: "" }));
    } else {
      setProduct(p => ({ ...p, [name]: value }));
    }
  };

  const handleImages = (e) => {
    const files = [...e.target.files];
    setImages(files);
    setPreview(files.map(f => URL.createObjectURL(f)));
  };

  const subcategories = product.category ? (SUBCATEGORY_MAP[product.category] || []) : [];

  const submitProduct = async (e) => {
    e.preventDefault();
    if (!product.name || !product.price || !product.category) {
      toast.warning("Name, price and category are required");
      return;
    }
    try {
      setLoading(true);
      const fd = new FormData();
      Object.keys(product).forEach(k => { if (product[k] !== "") fd.append(k, product[k]); });
      images.forEach(img => fd.append("images", img));
      await API.post("/products", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Product added successfully");
      navigate("/admin/products");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add product");
    } finally {
      setLoading(false);
    }
  };

  const inp = { width:"100%", boxSizing:"border-box", padding:"10px 14px", border:"1px solid #e2e8f0", borderRadius:8, fontSize:14, background:"#f8fafc", outline:"none", fontFamily:"inherit" };
  const lbl = { fontSize:13, fontWeight:600, color:"#374151", display:"block", marginBottom:5 };

  return (
    <AdminLayout>
      <div className="add-product">
        <h1>Add New Product</h1>

        <form onSubmit={submitProduct}>

          {/* Name */}
          <div>
            <label style={lbl}>Product Name *</label>
            <input name="name" placeholder="e.g. Dell Inspiron 15" value={product.name} onChange={handleChange} required style={inp} />
          </div>

          {/* Category + Subcategory side by side */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div>
              <label style={lbl}>Category *</label>
              <select name="category" value={product.category} onChange={handleChange} required style={inp}>
                <option value="">Select Category</option>
                {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Subcategory</label>
              <select
                name="subcategory"
                value={product.subcategory}
                onChange={handleChange}
                style={inp}
                disabled={subcategories.length === 0}
              >
                <option value="">{subcategories.length === 0 ? "— Select Category first —" : "All (no subcategory)"}</option>
                {subcategories.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Brand */}
          <div>
            <label style={lbl}>Brand</label>
            <input name="brand" placeholder="e.g. Dell" value={product.brand} onChange={handleChange} style={inp} />
          </div>

          {/* Description */}
          <div>
            <label style={lbl}>Description</label>
            <textarea name="description" placeholder="Product description…" value={product.description} onChange={handleChange} rows="4" style={{ ...inp, resize:"vertical" }} />
          </div>

          {/* Pricing row */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14 }}>
            <div>
              <label style={lbl}>Price (ETB) *</label>
              <input type="number" name="price" placeholder="e.g. 45000" value={product.price} onChange={handleChange} required min="0" style={inp} />
            </div>
            <div>
              <label style={lbl}>Original Price (ETB)</label>
              <input type="number" name="originalPrice" placeholder="Before discount" value={product.originalPrice} onChange={handleChange} min="0" style={inp} />
            </div>
            <div>
              <label style={lbl}>Discount Price (ETB)</label>
              <input type="number" name="discountPrice" placeholder="Sale price" value={product.discountPrice} onChange={handleChange} min="0" style={inp} />
            </div>
          </div>

          {/* Stock */}
          <div>
            <label style={lbl}>Stock Quantity *</label>
            <input type="number" name="stock" placeholder="0" value={product.stock} onChange={handleChange} required min="0" style={inp} />
          </div>

          {/* Images */}
          <div>
            <label style={lbl}>Product Images (up to 5)</label>
            <input type="file" multiple accept="image/*" onChange={handleImages} style={{ ...inp, background:"#f1f5f9", cursor:"pointer", padding:10 }} />
            {preview.length > 0 && (
              <div className="image-preview" style={{ marginTop:10 }}>
                {preview.map((src, i) => (
                  <img key={i} src={src} alt="preview" style={{ width:80, height:80, objectFit:"cover", borderRadius:8, border:"1px solid #e2e8f0" }} />
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Adding…" : "Add Product"}
          </button>

        </form>
      </div>
    </AdminLayout>
  );
}

export default AddProduct;
