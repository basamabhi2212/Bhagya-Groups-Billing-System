import React, { useRef } from 'react';
import type { Invoice } from '../types';

interface InvoiceModalProps {
    invoice: Invoice;
    isOpen: boolean;
    onClose: () => void;
}

const InvoiceModal: React.FC<InvoiceModalProps> = ({ invoice, isOpen, onClose }) => {
    const invoiceContentRef = useRef<HTMLDivElement>(null);

    const handlePrint = () => {
        window.print();
    };

    if (!isOpen) return null;

    return (
        <div id="invoice-modal-overlay" className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
            <style>
                {`
                @media print {
                    /* Hide everything except the printable modal area */
                    body > *:not(#invoice-modal-overlay) {
                        display: none !important;
                    }

                    /* Reset modal styles to take up the full page */
                    #invoice-modal-overlay {
                        position: static !important;
                        background: none !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        overflow: visible !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }

                    #invoice-modal-container {
                        position: static !important;
                        display: block !important;
                        width: 100% !important;
                        height: auto !important;
                        max-height: none !important;
                        overflow: visible !important;
                        box-shadow: none !important;
                        border: none !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        color-scheme: light !important;
                    }
                    
                    /* Hide the button footer inside the modal */
                    .no-print {
                        display: none !important;
                    }

                    /* Make sure the invoice content is the only thing showing */
                    #invoice-modal-container > *:not(#invoice-section) {
                        display: none !important;
                    }
                     #invoice-modal-container > #invoice-section {
                        display: block !important;
                    }

                    /* Style the invoice section itself */
                    #invoice-section {
                        padding: 0 !important;
                        margin: 0 !important;
                        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
                        font-size: 12pt;
                    }

                    /* Force light mode colors for all text and elements within the invoice */
                    #invoice-section, #invoice-section * {
                        color: #000000 !important;
                        background-color: #ffffff !important;
                        box-shadow: none !important;
                        text-shadow: none !important;
                        border-color: #cccccc !important;
                    }
                    
                    #invoice-section h1, #invoice-section h2, #invoice-section h3, #invoice-section p {
                        page-break-after: avoid;
                        page-break-inside: avoid;
                    }
                    
                    /* Table styles for printing */
                    #invoice-section table {
                        width: 100%;
                        border-collapse: collapse;
                        page-break-inside: auto;
                    }
                    #invoice-section thead {
                        display: table-header-group; /* Repeat header on each page */
                    }
                    #invoice-section tr {
                        page-break-inside: avoid !important;
                        page-break-after: auto;
                    }
                    #invoice-section th, #invoice-section td {
                        border: 1px solid #cccccc !important;
                        padding: 8px;
                    }

                    #invoice-section header, #invoice-section footer, #invoice-section section {
                         page-break-inside: avoid;
                    }
                }
                `}
            </style>
            <div id="invoice-modal-container" className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
                <div id="invoice-section" className="overflow-y-auto p-6">
                    <div ref={invoiceContentRef} className="text-gray-800 dark:text-gray-200">
                        <header className="flex justify-between items-start pb-6 border-b dark:border-gray-600">
                            <div>
                                <h1 className="text-2xl font-bold text-primary-900 dark:text-primary-300">{invoice.companyName}</h1>
                                <p className="text-gray-700 dark:text-gray-300">{invoice.companyAddress}</p>
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-right">{invoice.type.toUpperCase()}</h2>
                                <p className="text-gray-600 dark:text-gray-400 text-right">{invoice.invoiceId}</p>
                                <p className="text-gray-600 dark:text-gray-400 text-right">Date: {new Date(invoice.date).toLocaleDateString()}</p>
                            </div>
                        </header>

                        <section className="grid grid-cols-2 gap-8 my-6">
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Bill To:</h3>
                                <p className="font-bold">{invoice.customerName}</p>
                                <p>{invoice.customerAddress}</p>
                                <p>{invoice.mobileNumber}</p>
                            </div>
                             <div>
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Payment Details:</h3>
                                <p>Mode: {invoice.modeOfPayment}</p>
                                {invoice.transactionId && <p>Transaction ID: {invoice.transactionId}</p>}
                            </div>
                        </section>
                        
                        <section>
                             <table className="w-full text-left">
                                <thead className="bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100">
                                    <tr>
                                        <th className="p-3 font-semibold">Product</th>
                                        <th className="p-3 font-semibold text-center">Qty</th>
                                        <th className="p-3 font-semibold text-right">Price</th>
                                        <th className="p-3 font-semibold text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoice.lineItems.map((item, index) => (
                                        <tr key={index} className="border-b dark:border-gray-700">
                                            <td className="p-3">{item.productName}</td>
                                            <td className="p-3 text-center">{item.quantity}</td>
                                            <td className="p-3 text-right">₹{item.price.toFixed(2)}</td>
                                            <td className="p-3 text-right">₹{(item.price * item.quantity).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>
                        
                        <section className="flex justify-end mt-6">
                            <div className="w-full max-w-xs space-y-2">
                                <div className="flex justify-between">
                                    <span>Subtotal:</span>
                                    <span>₹{(invoice.totalBillAmount / (1 - invoice.discountPercentage / 100)).toFixed(2)}</span>
                                </div>
                                 <div className="flex justify-between">
                                    <span>Discount ({invoice.discountPercentage}%):</span>
                                    <span>- ₹{((invoice.totalBillAmount / (1 - invoice.discountPercentage / 100)) * (invoice.discountPercentage/100)).toFixed(2)}</span>
                                </div>
                                <div className="border-t dark:border-gray-600"></div>
                                <div className="flex justify-between font-bold text-lg text-gray-900 dark:text-gray-100">
                                    <span>Total:</span>
                                    <span>₹{invoice.totalBillAmount.toFixed(2)}</span>
                                </div>
                            </div>
                        </section>
                        
                        <footer className="text-center text-gray-600 dark:text-gray-400 text-sm pt-8 mt-8 border-t dark:border-gray-600">
                            Thank you for your business!
                        </footer>
                    </div>
                </div>

                <div className="p-4 border-t dark:border-gray-700 flex justify-between items-center no-print">
                     <h2 className="text-xl font-bold text-gray-900 dark:text-white">{invoice.type} Details</h2>
                     <div className="flex justify-end gap-4">
                        <button onClick={handlePrint} className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">Print</button>
                        <button onClick={handlePrint} className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">Download as PDF</button>
                        <button onClick={onClose} className="px-6 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">Close</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InvoiceModal;