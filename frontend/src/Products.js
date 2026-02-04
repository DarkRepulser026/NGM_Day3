import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { OverlayTrigger, Tooltip, Modal, Button, Form } from 'react-bootstrap';

function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState(null);
  const [sortOrder, setSortOrder] = useState('asc');
  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({ title: '', price: '', description: '' });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createData, setCreateData] = useState({ title: '', price: '', description: '', categoryId: '', images: [''] });
  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
      // Fetch categories for dropdown
      useEffect(() => {
        axios.get('https://api.escuelajs.co/api/v1/categories')
          .then(res => setCategories(res.data))
          .catch(err => console.error(err));
      }, []);
    // Handle create button
    const handleCreateClick = () => {
      setCreateData({ title: '', price: '', description: '', categoryId: '', images: [''] });
      setShowCreateModal(true);
    };

  // Handle create form change
  const handleCreateChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'images' && files && files[0]) {
      setImageFile(files[0]);
    } else {
      setCreateData({ ...createData, [name]: value });
    }
  };

  // Handle create form submit
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    let imageUrls = [];
    try {
      if (imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        const uploadRes = await axios.post('https://api.escuelajs.co/api/v1/files/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        imageUrls = [uploadRes.data.location];
      } else if (createData.images[0]) {
        imageUrls = [createData.images[0]];
      }
      const res = await axios.post('https://api.escuelajs.co/api/v1/products', {
        title: createData.title,
        price: Number(createData.price),
        description: createData.description,
        categoryId: Number(createData.categoryId),
        images: imageUrls
      });
      setProducts([res.data, ...products]);
      setShowCreateModal(false);
      setImageFile(null);
    } catch (err) {
      alert('Create failed. You may not have permission to create a product.');
    }
  };
  // Open modal with product details
  const handleRowClick = (product) => {
    setSelectedProduct(product);
    setEditMode(false);
    setShowModal(true);
    setEditData({
      title: product.title,
      price: product.price,
      description: product.description
    });
  };

  // Handle edit button
  const handleEditClick = () => {
    setEditMode(true);
  };

  // Handle edit form change
  const handleEditChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  // Handle edit form submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(`https://api.escuelajs.co/api/v1/products/${selectedProduct.id}`, {
        ...selectedProduct,
        title: editData.title,
        price: Number(editData.price),
        description: editData.description
      });
      // Update products list locally
      setProducts(products.map(p => p.id === selectedProduct.id ? res.data : p));
      setSelectedProduct(res.data);
      setEditMode(false);
    } catch (err) {
      alert('Update failed. You may not have permission to edit this product.');
    }
  };

  useEffect(() => {
    axios.get('https://api.escuelajs.co/api/v1/products')
      .then(res => setProducts(res.data))
      .catch(err => console.error(err));
  }, []);

  // Filter products by title
  let filteredProducts = products.filter(product =>
    product.title.toLowerCase().includes(search.toLowerCase())
  );

  // Sorting logic
  if (sortField) {
    filteredProducts = [...filteredProducts].sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];
      if (sortField === 'title') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Pagination logic
  const totalPages = Math.ceil(filteredProducts.length / pageSize);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handlePageSizeChange = (e) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return '';
    return sortOrder === 'asc' ? '▲' : '▼';
  };

    // CSV export helper
  function exportCSV() {
    const headers = ['ID', 'Title', 'Price', 'Category', 'Images'];
    const rows = paginatedProducts.map(product => [
      product.id,
      '"' + product.title.replace(/"/g, '""') + '"',
      product.price,
      '"' + (product.category?.name || '') + '"',
      '"' + (Array.isArray(product.images) ? product.images.join(', ') : product.images) + '"'
    ]);
    let csv = headers.join(',') + '\n';
    csv += rows.map(r => r.join(',')).join('\n');
    // Download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center">
        <h2>Product Dashboard</h2>
        <Button variant="success" onClick={handleCreateClick}>Create Product</Button>
      </div>
      <div className="row mb-3">
        <div className="col-md-6 mb-2">
          <input
            type="text"
            className="form-control"
            placeholder="Search by title..."
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
          />
        </div>
        <div className="col-md-4 mb-2">
          <select className="form-select" value={pageSize} onChange={handlePageSizeChange}>
            <option value={5}>5 / page</option>
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
          </select>
        </div>
        <div className="col-md-2 mb-2 d-flex align-items-center">
          <button className="btn btn-outline-primary w-100" onClick={exportCSV}>Export CSV</button>
        </div>
      </div>
      <table className="table table-bordered table-hover mt-3">
        <thead className="table-light">
          <tr>
            <th>ID</th>
            <th style={{cursor: 'pointer'}} onClick={() => handleSort('title')}>
              Title {getSortIcon('title')}
            </th>
            <th style={{cursor: 'pointer'}} onClick={() => handleSort('price')}>
              Price {getSortIcon('price')}
            </th>
            <th>Category</th>
            <th>Images</th>
          </tr>
        </thead>
        <tbody>
          {paginatedProducts.map(product => (
            <OverlayTrigger
              key={product.id}
              placement="top"
              overlay={<Tooltip id={`tooltip-${product.id}`}>{product.description}</Tooltip>}
            >
              <tr style={{ cursor: 'pointer' }} onClick={() => handleRowClick(product)}>
                <td>{product.id}</td>
                <td>{product.title}</td>
                <td>{product.price}</td>
                <td>{product.category?.name}</td>
                <td>
                  {Array.isArray(product.images) ? (
                    product.images.map((img, idx) => (
                      <img key={idx} src={img} alt="img" style={{width: '40px', marginRight: '4px'}} />
                    ))
                  ) : (
                    <img src={product.images} alt="img" style={{width: '40px'}} />
                  )}
                </td>
              </tr>
            </OverlayTrigger>
          ))}
        </tbody>
      </table>
      {/* Pagination controls */}
      <nav>
        <ul className="pagination justify-content-center">
          <li className={`page-item${currentPage === 1 ? ' disabled' : ''}`}>
            <button className="page-link" onClick={() => handlePageChange(currentPage - 1)}>Previous</button>
          </li>
          {Array.from({ length: totalPages }, (_, i) => (
            <li key={i + 1} className={`page-item${currentPage === i + 1 ? ' active' : ''}`}>
              <button className="page-link" onClick={() => handlePageChange(i + 1)}>{i + 1}</button>
            </li>
          ))}
          <li className={`page-item${currentPage === totalPages ? ' disabled' : ''}`}>
            <button className="page-link" onClick={() => handlePageChange(currentPage + 1)}>Next</button>
          </li>
        </ul>
      </nav>
      {/* Create Product Modal */}
      <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Create Product</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleCreateSubmit}>
            <Form.Group className="mb-2">
              <Form.Label>Title</Form.Label>
              <Form.Control name="title" value={createData.title} onChange={handleCreateChange} required />
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Price</Form.Label>
              <Form.Control name="price" type="number" value={createData.price} onChange={handleCreateChange} required />
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Description</Form.Label>
              <Form.Control name="description" value={createData.description} onChange={handleCreateChange} required />
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Category</Form.Label>
              <Form.Select name="categoryId" value={createData.categoryId} onChange={handleCreateChange} required>
                <option value="">Select category...</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Image</Form.Label>
              <Form.Control name="images" type="file" accept="image/*" onChange={handleCreateChange} />
              <Form.Text>Upload an image file</Form.Text>
            </Form.Group>
            <Button variant="primary" type="submit">Create</Button>
            <Button variant="secondary" className="ms-2" onClick={() => setShowCreateModal(false)}>Cancel</Button>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Product Detail/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Product Detail</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedProduct && !editMode && (
            <>
              <p><strong>ID:</strong> {selectedProduct.id}</p>
              <p><strong>Title:</strong> {selectedProduct.title}</p>
              <p><strong>Price:</strong> {selectedProduct.price}</p>
              <p><strong>Description:</strong> {selectedProduct.description}</p>
              <p><strong>Category:</strong> {selectedProduct.category?.name}</p>
              <div><strong>Images:</strong><br />
                {Array.isArray(selectedProduct.images) ? (
                  selectedProduct.images.map((img, idx) => (
                    <img key={idx} src={img} alt="img" style={{width: '60px', marginRight: '4px'}} />
                  ))
                ) : (
                  <img src={selectedProduct.images} alt="img" style={{width: '60px'}} />
                )}
              </div>
            </>
          )}
          {selectedProduct && editMode && (
            <Form onSubmit={handleEditSubmit}>
              <Form.Group className="mb-2">
                <Form.Label>Title</Form.Label>
                <Form.Control name="title" value={editData.title} onChange={handleEditChange} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Price</Form.Label>
                <Form.Control name="price" type="number" value={editData.price} onChange={handleEditChange} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Description</Form.Label>
                <Form.Control name="description" value={editData.description} onChange={handleEditChange} required />
              </Form.Group>
              <Button variant="primary" type="submit">Save</Button>
              <Button variant="secondary" className="ms-2" onClick={() => setEditMode(false)}>Cancel</Button>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          {!editMode && <Button variant="warning" onClick={handleEditClick}>Edit</Button>}
          <Button variant="secondary" onClick={() => setShowModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Products;
