import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { collection, onSnapshot, addDoc } from 'firebase/firestore';
import { db, productsCollection, invoicesCollection } from '../services/firebase';
import type { Product, LineItem, Invoice } from '../types';
import { useAuth } from '../contexts/AuthContext';
import InvoiceModal from '../components/InvoiceModal';


const createEmptyLineItem = (): LineItem => ({
    id: crypto.randomUUID(),
    productId: '',
    productName: '',
    quantity: 1,
    price: 0,
    gstRate: 0,
    totalPrice: 0,
});

const Billing: React.FC = () => {
    const { user } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [customerName, setCustomerName] = useState('');
    const [mobileNumber, setMobileNumber] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [lineItems, setLineItems] = useState<LineItem[]>([createEmptyLineItem()]);
    const [discountPercentage, setDiscountPercentage] = useState(0);
    const [modeOfPayment, setModeOfPayment] = useState<'UPI' | 'Bank Transfer' | 'Cash' | ''>('');
    const [transactionId, setTransactionId] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);
    const [savedInvoice, setSavedInvoice] = useState<Invoice | null>(null);
    const [documentType, setDocumentType] = useState<'Invoice' | 'Estimation'>('Invoice');

    useEffect(() => {
        const unsubscribe = onSnapshot(productsCollection, (snapshot) => {
            const productsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
            setProducts(productsData);
        }, (error) => {
             console.warn("Could not fetch products, possibly offline.", error.message);
        });
        return () => unsubscribe();
    }, []);

    const updateLineItem = (index: number, updatedValues: Partial<LineItem>) => {
        const newLineItems = [...lineItems];
        const item = { ...newLineItems[index], ...updatedValues };

        // Recalculate total price for the item
        const price = item.price || 0;
        const quantity = item.quantity || 0;
        const gstRate = item.gstRate || 0;
        item.totalPrice = price * quantity * (1 + gstRate / 100);

        newLineItems[index] = item;
        setLineItems(newLineItems);
    };
    
    const handleProductSelect = (index: number, productId: string) => {
        const product = products.find(p => p.id === productId);
        if (product) {
            updateLineItem(index, {
                productId: product.id,
                productName: product.name,
                price: product.price,
                gstRate: product.gstRate,
            });
            
            // Add a new line only if a product is selected in the last row
            if (index === lineItems.length - 1) {
                setLineItems(prev => [...prev, createEmptyLineItem()]);
            }
        }
    };

    const handleQuantityChange = (index: number, quantity: number) => {
        updateLineItem(index, { quantity });
        // Only add a new row if this is the last row, it already has a product selected, and quantity is positive.
        if (index === lineItems.length - 1 && lineItems[index].productId && quantity > 0) {
            setLineItems(prev => [...prev, createEmptyLineItem()]);
        }
    };
    
    const handleGstChange = (index: number, gstRate: number) => {
        const newGstRate = Number.isNaN(gstRate) ? 0 : gstRate;
        updateLineItem(index, { gstRate: newGstRate });
    };

    const removeLineItem = (index: number) => {
        if (lineItems.length > 1) {
            const newLineItems = lineItems.filter((_, i) => i !== index);
            setLineItems(newLineItems);
        }
    };

    const subTotal = useMemo(() => {
        return lineItems.reduce((acc, item) => acc + item.totalPrice, 0);
    }, [lineItems]);

    const totalBillAmount = useMemo(() => {
        const discountAmount = subTotal * (discountPercentage / 100);
        return subTotal - discountAmount;
    }, [subTotal, discountPercentage]);

    const resetForm = useCallback(() => {
        setCustomerName('');
        setMobileNumber('');
        setCustomerAddress('');
        setLineItems([createEmptyLineItem()]);
        setDiscountPercentage(0);
        setModeOfPayment('');
        setTransactionId('');
        setDocumentType('Invoice');
    }, []);

    const handleSaveInvoice = async () => {
        if (!customerName) {
            alert("Please enter a customer name.");
            return;
        }
        
        const finalLineItems = lineItems.filter(item => item.productId && item.quantity > 0);
        if (finalLineItems.length === 0) {
            alert(`Please add at least one product to the ${documentType}.`);
            return;
        }

        if ((modeOfPayment === 'UPI' || modeOfPayment === 'Bank Transfer') && !transactionId) {
            alert("Transaction ID is required for UPI and Bank Transfer payments.");
            return;
        }

        setIsSaving(true);

        const invoiceData: Omit<Invoice, 'id' | 'userId' | 'isOffline'> = {
            invoiceId: `${documentType === 'Invoice' ? 'BG' : 'EST'}-${Date.now()}`,
            type: documentType,
            date: new Date().toISOString(),
            companyName: 'Bhagya Groups',
            companyAddress: 'Beeramguda, Hyderabad 502032',
            customerName,
            mobileNumber,
            customerAddress,
            lineItems: finalLineItems.map(({ id, ...rest }) => rest), // Omit client-side id
            discountPercentage,
            totalBillAmount,
            modeOfPayment,
            transactionId: transactionId || undefined,
        };

        if (!user) {
            // Save to local storage when in disconnected mode
            try {
                const localInvoicesJSON = localStorage.getItem('localInvoices');
                const localInvoices: Invoice[] = localInvoicesJSON ? JSON.parse(localInvoicesJSON) : [];
                
                const newInvoice: Invoice = {
                    id: crypto.randomUUID(), // Local unique ID
                    ...invoiceData,
                    userId: 'local-user', // Placeholder for disconnected state
                    isOffline: true,
                };
                
                localInvoices.push(newInvoice);
                localStorage.setItem('localInvoices', JSON.stringify(localInvoices));
                
                setSavedInvoice(newInvoice);
                setShowInvoiceModal(true);
                resetForm();
            } catch (error: any) {
                console.error("Failed to save to local storage:", error);
                let errorMessage = "An unknown error occurred while saving locally. Please check your browser's console for details.";
                
                if (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
                    errorMessage = "Could not save. Your browser's local storage is full. Please clear some space or contact support.";
                } else if (error.name === 'SecurityError') {
                    errorMessage = "Could not save. Local storage seems to be disabled in your browser settings. Please enable it to save data while offline.";
                }
                
                alert(errorMessage);
            } finally {
                setIsSaving(false);
            }
            return;
        }

        const newInvoice: Invoice = {
            ...invoiceData,
            userId: user.uid,
        };

        try {
            const docRef = await addDoc(invoicesCollection, newInvoice);
            setSavedInvoice({ ...newInvoice, id: docRef.id });
            setShowInvoiceModal(true);
            resetForm();
        } catch (error) {
            console.error("Error adding document: ", error);
            alert(`Failed to save ${documentType}. Please try again.`);
        } finally {
            setIsSaving(false);
        }
    };


    const inputClasses = "w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 focus:ring-primary-500 focus:border-primary-500";

    return (
        <div className="container mx-auto">
            {savedInvoice && (
                <InvoiceModal
                    invoice={savedInvoice}
                    isOpen={showInvoiceModal}
                    onClose={() => setShowInvoiceModal(false)}
                />
            )}
             <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mb-6">
                <h1 className="text-3xl font-bold text-black dark:text-white">Create {documentType}</h1>
                <div className="flex items-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mr-3">Estimation</span>
                    <label htmlFor="type-toggle" className="inline-flex relative items-center cursor-pointer">
                        <input type="checkbox" id="type-toggle" className="sr-only peer" checked={documentType === 'Invoice'} onChange={() => setDocumentType(prev => prev === 'Invoice' ? 'Estimation' : 'Invoice')} />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 ml-3">Invoice</span>
                </div>
            </div>


            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h2 className="text-xl font-semibold text-primary-900 dark:text-primary-300">Bhagya Groups</h2>
                        <p className="text-gray-700 dark:text-gray-300">Beeramguda, Hyderabad 502032</p>
                    </div>
                    <div className="space-y-4">
                        <input type="text" placeholder="Customer Name" value={customerName} onChange={e => setCustomerName(e.target.value)} className={inputClasses} />
                        <input type="text" placeholder="Mobile Number" value={mobileNumber} onChange={e => setMobileNumber(e.target.value)} className={inputClasses} />
                        <textarea placeholder="Customer Address" value={customerAddress} onChange={e => setCustomerAddress(e.target.value)} className={inputClasses} rows={2}></textarea>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md overflow-x-auto">
                <table className="w-full min-w-max text-left text-gray-800 dark:text-gray-200">
                    <thead className="border-b dark:border-gray-700">
                        <tr>
                            <th className="p-2 w-12 font-semibold">S.No.</th>
                            <th className="p-2 w-2/5 font-semibold">Product Name</th>
                            <th className="p-2 w-20 font-semibold">Qty</th>
                            <th className="p-2 w-32 font-semibold">Price</th>
                            <th className="p-2 w-24 font-semibold">GST</th>
                            <th className="p-2 w-32 font-semibold">Total</th>
                            <th className="p-2 w-12"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {lineItems.map((item, index) => (
                            <tr key={item.id} className="border-b dark:border-gray-700 last:border-b-0">
                                <td className="p-2">{index + 1}</td>
                                <td className="p-2">
                                    <select value={item.productId} onChange={e => handleProductSelect(index, e.target.value)} className={inputClasses}>
                                        <option value="">Select Product</option>
                                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                </td>
                                <td className="p-2"><input type="number" min="1" value={item.quantity} onChange={e => handleQuantityChange(index, parseInt(e.target.value) || 1)} className={inputClasses}/></td>
                                <td className="p-2">₹{item.price.toFixed(2)}</td>
                                <td className="p-2">
                                    <select value={item.gstRate} onChange={e => handleGstChange(index, parseInt(e.target.value))} className={inputClasses}>
                                        <option value="0">0%</option>
                                        <option value="5">5%</option>
                                        <option value="18">18%</option>
                                    </select>
                                </td>
                                <td className="p-2 font-semibold">₹{item.totalPrice.toFixed(2)}</td>
                                <td className="p-2">
                                    {lineItems.length > 1 &&
                                        <button onClick={() => removeLineItem(index)} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-500 font-bold text-xl">&times;</button>
                                    }
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start mt-6 gap-6">
                 <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md w-full md:w-auto text-gray-800 dark:text-gray-200">
                    <h3 className="font-semibold mb-3 text-lg">Payment Details</h3>
                    <div className="flex flex-col space-y-3">
                        <div className="flex items-center gap-4">
                            <label><input type="radio" name="payment" value="UPI" checked={modeOfPayment === 'UPI'} onChange={e => setModeOfPayment('UPI')} className="mr-2"/>UPI</label>
                            <label><input type="radio" name="payment" value="Bank Transfer" checked={modeOfPayment === 'Bank Transfer'} onChange={e => setModeOfPayment('Bank Transfer')} className="mr-2"/>Bank Transfer</label>
                             <label><input type="radio" name="payment" value="Cash" checked={modeOfPayment === 'Cash'} onChange={e => setModeOfPayment('Cash')} className="mr-2"/>Cash</label>
                        </div>
                        {(modeOfPayment === 'UPI' || modeOfPayment === 'Bank Transfer') && (
                            <input type="text" placeholder="Transaction ID" value={transactionId} onChange={e => setTransactionId(e.target.value)} className={`${inputClasses} mt-2`} />
                        )}
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md w-full md:w-1/3 space-y-4">
                    <div className="flex justify-between items-center text-gray-700 dark:text-gray-300">
                        <span>Subtotal:</span>
                        <span className="font-semibold">₹{subTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-gray-700 dark:text-gray-300">
                        <label htmlFor="discount" className="">Discount (%):</label>
                        <input id="discount" type="number" value={discountPercentage} onChange={e => setDiscountPercentage(parseFloat(e.target.value) || 0)} className={`${inputClasses} w-24 text-right`}/>
                    </div>
                     <div className="border-t dark:border-gray-700 my-2"></div>
                    <div className="flex justify-between items-center text-2xl font-bold text-primary-900 dark:text-primary-300">
                        <span>Total:</span>
                        <span>₹{totalBillAmount.toFixed(2)}</span>
                    </div>
                    <button onClick={handleSaveInvoice} disabled={isSaving} className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg hover:bg-primary-700 disabled:bg-primary-400 disabled:cursor-not-allowed transition-colors">
                        {isSaving ? 'Saving...' : `Save & Generate ${documentType}`}
                    </button>
                    {!user && <p className="text-xs text-yellow-600 dark:text-yellow-400 text-center mt-2">Not connected to server. Data will be saved locally.</p>}
                </div>
            </div>
        </div>
    );
};

export default Billing;