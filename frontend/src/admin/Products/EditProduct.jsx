import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../../api/axios";
import AdminLayout from "../components/AdminLayout";
import { useToast } from "../../context/ToastContext";
import { getImageUrl } from "../../utils/imageUrl";
import { SUBCATEGORY_MAP } from "../../data/subcategoryMap";
import "./AddProduct.css";

function EditProduct() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const toast    = useToast();

  const [images,     setImages]     = useState([]);
  const [preview,    setPreview]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [categories, setCategories] = useState([]);

  const [product, setProduct] = useState({
    name:"", category:"", subcategory:"", brand:"",
    description:"", price:"", originalPrice:"", discountPrice:"", stock:"",
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          API.get(`/products/${id}`),
          API.get("/categories"),
        ]);
        const data = pRes.data.product || pRes.data;
        setProduct({
          name:          data.name          || "",
          category:      data.category      || "",
          subcategory:   data.subcategory   || "",
          brand:         data.brand         || "",
          description:   data.description   || "",
          price:         data.price         || "",
          originalPrice: data.originalPrice || "",
          discountPrice: data.discountPrice || "",
          stock:         data.stock         || "",
        });
        if (data.images?.length > 0) setPreview(data.images);
        setCategories(cRes.data || []);
      } catch (err) {
        toast.error("Failed to load product");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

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

  const updateProduct = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const fd = new FormData();
      Object.keys(product).forEach(k => fd.append(k, product[k]));
      images.forEach(img => fd.append("images", img));
      await API.put(`/products/${id}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Product updated successfully");
      navigate("/admin/products");
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <AdminLayout>
      <div style={{ padding:28, color:"#64748b", display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:20, height:20, border:"2px solid #e2e8f0", borderTopColor:"#2563eb", borderRadius:"50%", animation:"spin 0.7s linear infinite" }} />
        Loading product…
      </div>
    </AdminLayout>
  );

  const inp = { width:"100%", boxSizing:"border-box", padding:"10px 14px", border:"1px solid #e2e8f0", borderRadius:8, fontSize:14, background:"#f8fafc", outline:"none", fontFamily:"inherit" };
  const lbl = { fontSize:13, fontWeight:600, color:"#374151", display:"block", marginBottom:5 };

  return (
    <AdminLayout>
      <div className="add-product">
        <h1>Edit Product</h1>

        <form onSubmit={updateProduct}>

          {/* Name */}
          <div>
            <label style={lbl}>Product Name *</label>
            <input name="name" value={product.name} onChange={handleChange} required style={inp} />
          </div>

          {/* Category + Subcategory */}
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
            <input name="brand" value={product.brand} onChange={handleChange} style={inp} />
          </div>

          {/* Description */}
          <div>
            <label style={lbl}>Description</label>
            <textarea name="description" value={product.description} onChange={handleChange} rows="4" style={{ ...inp, resize:"vertical" }} />
          </div>

          {/* Pricing */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14 }}>
            <div>
              <label style={lbl}>Price (ETB) *</label>
              <input type="number" name="price" value={product.price} onChange={handleChange} required min="0" style={inp} />
            </div>
            <div>
              <label style={lbl}>Original Price (ETB)</label>
              <input type="number" name="originalPrice" value={product.originalPrice} onChange={handleChange} min="0" style={inp} />
            </div>
            <div>
              <label style={lbl}>Discount Price (ETB)</label>
              <input type="number" name="discountPrice" value={product.discountPrice} onChange={handleChange} min="0" style={inp} />
            </div>
          </div>

          {/* Stock */}
          <div>
            <label style={lbl}>Stock Quantity</label>
            <input type="number" name="stock" value={product.stock} onChange={handleChange} min="0" style={inp} />
          </div>

          {/* Images */}
          <div>
            <label style={lbl}>Product Images (replace — upload new to override)</label>
            <input type="file" multiple accept="image/*" onChange={handleImages} style={{ ...inp, background:"#f1f5f9", cursor:"pointer", padding:10 }} />
            {preview.length > 0 && (
              <div className="image-preview" style={{ marginTop:10 }}>
                {preview.map((img, i) => (
                  <img
                    key={i}
                    src={img.startsWith("blob") ? img : getImageUrl(img)}
                    alt="preview"
                    style={{ width:80, height:80, objectFit:"cover", borderRadius:8, border:"1px solid #e2e8f0" }}
                  />
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={saving}>
            {saving ? "Updating…" : "Update Product"}
          </button>

        </form>
      </div>
    </AdminLayout>
  );
}

export default EditProduct;
