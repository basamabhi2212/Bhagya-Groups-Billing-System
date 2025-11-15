
import React, { useState, useEffect, useMemo } from 'react';
import { onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { productsCollection } from '../services/firebase';
import type { Product } from '../types';
import { useAuth } from '../contexts/AuthContext';

const ProductModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (product: Omit<Product, 'id'>) => void;
    productToEdit: Product | null;
}> = ({ isOpen, onClose, onSave, productToEdit }) => {
    const [name, setName] = useState('');
    const [price, setPrice] = useState(0);
    const [description, setDescription] = useState('');
    const [gstRate, setGstRate] = useState(18);

    useEffect(() => {
        if (productToEdit) {
            setName(productToEdit.name);
            setPrice(productToEdit.price);
            setDescription(productToEdit.description);
            setGstRate(productToEdit.gstRate);
        } else {
            setName('');
            setPrice(0);
            setDescription('');
            setGstRate(18);
        }
    }, [productToEdit, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ name, price, description, gstRate });
    };

    const inputClasses = "w-full p-3 border rounded-md bg-gray-50 dark:bg-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 focus:ring-primary-500 focus:border-primary-500";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-md">
                <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">{productToEdit ? 'Edit Product' : 'Add New Product'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" placeholder="Product Name" value={name} onChange={e => setName(e.target.value)} className={inputClasses} required />
                    <input type="number" placeholder="Price" value={price} onChange={e => setPrice(parseFloat(e.target.value) || 0)} className={inputClasses} required />
                    <textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} className={inputClasses} rows={3}></textarea>
                    <div>
                        <label htmlFor="gstRate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">GST Rate (%)</label>
                        <select id="gstRate" value={gstRate} onChange={e => setGstRate(parseInt(e.target.value))} className={`${inputClasses} mt-1`}>
                            <option value="5">5%</option>
                            <option value="18">18%</option>
                        </select>
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-6 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">{productToEdit ? 'Update' : 'Save'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const Products: React.FC = () => {
    const { role } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [productToEdit, setProductToEdit] = useState<Product | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);

    const canManageProducts = role === 'Admin' || role === 'Manager';

    useEffect(() => {
        const unsubscribe = onSnapshot(productsCollection, (snapshot) => {
            const productsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
            setProducts(productsData);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleSaveProduct = async (productData: Omit<Product, 'id'>) => {
        if (!canManageProducts) return;
        const price = Number.isNaN(productData.price) ? 0 : productData.price;
        try {
            if (productToEdit) {
                const productDoc = doc(productsCollection, productToEdit.id);
                await updateDoc(productDoc, { ...productData, price });
            } else {
                await addDoc(productsCollection, { ...productData, price });
            }
            setIsModalOpen(false);
            setProductToEdit(null);
        } catch (error) {
            console.error("Error saving product:", error);
            alert("Failed to save product. This might be due to database permissions. Please check the console for more details.");
        }
    };

    const handleDeleteProduct = async (id: string) => {
        if (!canManageProducts) return;
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                const productDoc = doc(productsCollection, id);
                await deleteDoc(productDoc);
            } catch (error) {
                 console.error("Error deleting product:", error);
                alert("Failed to delete product. This might be due to database permissions. Please check the console for more details.");
            }
        }
    };
    
    const openEditModal = (product: Product) => {
        setProductToEdit(product);
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setProductToEdit(null);
        setIsModalOpen(true);
    };

    const filteredProducts = useMemo(() => {
        return products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [products, searchTerm]);

    return (
        <div>
            {canManageProducts && (
                <ProductModal 
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveProduct}
                    productToEdit={productToEdit}
                />
            )}
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-black dark:text-white">Manage Products</h1>
                {canManageProducts && (
                    <button onClick={openAddModal} className="bg-primary-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-700 transition-colors">
                        Add Product
                    </button>
                )}
            </div>
            
            <div className="mb-4">
                <input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full p-3 border rounded-lg shadow-sm bg-white dark:bg-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600"
                />
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                            <tr>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Name</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Price</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">GST Rate</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Description</th>
                                {canManageProducts && <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="text-gray-800 dark:text-gray-300">
                            {loading ? (
                                <tr><td colSpan={canManageProducts ? 5 : 4} className="text-center p-8">Loading products...</td></tr>
                            ) : filteredProducts.length === 0 ? (
                                <tr><td colSpan={canManageProducts ? 5 : 4} className="text-center p-8 text-gray-500 dark:text-gray-400">No products found.</td></tr>
                            ) : (
                                filteredProducts.map(product => (
                                    <tr key={product.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-4">{product.name}</td>
                                        <td className="p-4">₹{product.price.toFixed(2)}</td>
                                        <td className="p-4">{product.gstRate}%</td>
                                        <td className="p-4 truncate max-w-xs">{product.description}</td>
                                        {canManageProducts && (
                                            <td className="p-4 flex gap-2">
                                                <button onClick={() => openEditModal(product)} className="text-blue-600 dark:text-blue-400 hover:underline">Edit</button>
                                                <button onClick={() => handleDeleteProduct(product.id)} className="text-red-600 dark:text-red-400 hover:underline">Delete</button>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Products;