import React, { useState, useEffect, useMemo } from 'react';
import { onSnapshot, collection, orderBy, query } from 'firebase/firestore';
import { db, invoicesCollection } from '../services/firebase';
import type { Invoice } from '../types';
import { useAuth } from '../contexts/AuthContext';

const Finance: React.FC = () => {
    const { role } = useAuth();
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'Invoice' | 'Estimation'>('all');


    useEffect(() => {
        const q = query(invoicesCollection, orderBy('date', 'desc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const firestoreInvoices = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
            
            const localInvoicesJSON = localStorage.getItem('localInvoices');
            const localInvoices: Invoice[] = localInvoicesJSON ? JSON.parse(localInvoicesJSON) : [];
    
            // Merge and de-duplicate. Firestore is source of truth.
            const allInvoices = new Map<string, Invoice>();
            // Add local first
            localInvoices.forEach(inv => allInvoices.set(inv.invoiceId, inv));
            // Overwrite with firestore invoices if IDs match
            firestoreInvoices.forEach(inv => allInvoices.set(inv.invoiceId, { ...inv, isOffline: false }));
            
            const uniqueInvoices = Array.from(allInvoices.values());
            uniqueInvoices.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            
            setInvoices(uniqueInvoices);
            setLoading(false);

        }, (error) => {
            console.error("Firestore connection failed. Loading local records only.", error);
            // If firestore fails, only load local invoices
            const localInvoicesJSON = localStorage.getItem('localInvoices');
            const localInvoices: Invoice[] = localInvoicesJSON ? JSON.parse(localInvoicesJSON) : [];
            localInvoices.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            setInvoices(localInvoices);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);
    
    const filteredInvoices = useMemo(() => {
        return invoices.filter(invoice => {
            // Type filter
            const matchesType = typeFilter === 'all' || invoice.type === typeFilter;
            if (!matchesType) {
                return false;
            }

            // Search filter
            const searchTermLower = searchTerm.toLowerCase();
            const matchesSearch = searchTerm === '' ||
                invoice.customerName.toLowerCase().includes(searchTermLower) ||
                invoice.invoiceId.toLowerCase().includes(searchTermLower);

            if (!matchesSearch) {
                return false;
            }

            // Date range filter
            const invoiceDate = new Date(invoice.date);
            
            if (startDate) {
                const start = new Date(startDate);
                start.setHours(0, 0, 0, 0);
                if (invoiceDate < start) return false;
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                if (invoiceDate > end) return false;
            }

            return true;
        });
    }, [invoices, searchTerm, startDate, endDate, typeFilter]);

    const handleDownloadCSV = () => {
        if(filteredInvoices.length === 0) {
            alert("No data to download for the selected filters.");
            return;
        }
        const headers = ["ID", "Type", "Date", "Customer Name", "Amount", "Payment Mode", "Transaction ID", "Status"];
        const csvRows = [headers.join(',')];

        filteredInvoices.forEach(invoice => {
            const row = [
                invoice.invoiceId,
                invoice.type,
                new Date(invoice.date).toLocaleDateString(),
                `"${(invoice.customerName || '').replace(/"/g, '""')}"`,
                invoice.totalBillAmount.toFixed(2),
                invoice.modeOfPayment,
                invoice.transactionId || '',
                invoice.isOffline ? 'Local' : 'Synced'
            ];
            csvRows.push(row.join(','));
        });

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `financial_report.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (role !== 'Admin' && role !== 'Finance Manager') {
        return (
            <div className="text-gray-900 dark:text-gray-100">
                <h1 className="text-3xl font-bold text-black dark:text-white mb-6">Access Denied</h1>
                <p>You do not have permission to view this page.</p>
            </div>
        );
    }

    const inputClasses = "p-2 border rounded-md bg-white dark:bg-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 focus:ring-primary-500 focus:border-primary-500";
    const filterButtonClasses = "px-4 py-2 rounded-md text-sm font-semibold transition-colors";
    const activeFilterButtonClasses = "bg-primary-600 text-white";
    const inactiveFilterButtonClasses = "bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600";

    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h1 className="text-3xl font-bold text-black dark:text-white">Finance Records</h1>
                {role === 'Finance Manager' && (
                    <button onClick={handleDownloadCSV} className="bg-green-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-700 transition-colors w-full md:w-auto">
                        Download as CSV
                    </button>
                )}
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md mb-6 space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="md:col-span-1">
                         <label htmlFor="search-input" className="sr-only">Search</label>
                         <input
                            id="search-input"
                            type="text"
                            placeholder="Search by Customer or ID..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className={`${inputClasses} w-full`}
                         />
                     </div>
                     <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className="flex items-center gap-2">
                             <label htmlFor="start-date" className="font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">From:</label>
                             <input
                                id="start-date"
                                type="date"
                                value={startDate}
                                onChange={e => setStartDate(e.target.value)}
                                className={`${inputClasses} w-full`}
                             />
                        </div>
                        <div className="flex items-center gap-2">
                            <label htmlFor="end-date" className="font-semibold text-gray-700 dark:text-gray-300">To:</label>
                             <input
                                id="end-date"
                                type="date"
                                value={endDate}
                                onChange={e => setEndDate(e.target.value)}
                                className={`${inputClasses} w-full`}
                             />
                        </div>
                     </div>
                 </div>
                 <div className="flex flex-wrap items-center gap-2 pt-4 border-t dark:border-gray-700">
                    <span className="font-semibold text-gray-700 dark:text-gray-300 mr-2">Show:</span>
                    <button onClick={() => setTypeFilter('all')} className={`${filterButtonClasses} ${typeFilter === 'all' ? activeFilterButtonClasses : inactiveFilterButtonClasses}`}>All</button>
                    <button onClick={() => setTypeFilter('Invoice')} className={`${filterButtonClasses} ${typeFilter === 'Invoice' ? activeFilterButtonClasses : inactiveFilterButtonClasses}`}>Invoices</button>
                    <button onClick={() => setTypeFilter('Estimation')} className={`${filterButtonClasses} ${typeFilter === 'Estimation' ? activeFilterButtonClasses : inactiveFilterButtonClasses}`}>Estimations</button>
                 </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                            <tr>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">ID</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Type</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Date</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Customer Name</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Amount</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Payment Mode</th>
                            </tr>
                        </thead>
                        <tbody className="text-gray-800 dark:text-gray-300">
                            {loading ? (
                                <tr><td colSpan={6} className="text-center p-8">Loading records...</td></tr>
                            ) : filteredInvoices.length === 0 ? (
                                <tr><td colSpan={6} className="text-center p-8 text-gray-500 dark:text-gray-400">No records found for the selected filters.</td></tr>
                            ) : (
                                filteredInvoices.map(invoice => (
                                    <tr key={invoice.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-4 font-mono text-sm">
                                            {invoice.isOffline && (
                                                <span title="Saved locally. Not synced." className="inline-flex items-center mr-2 text-yellow-500">
                                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                                                </span>
                                            )}
                                            {invoice.invoiceId}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${invoice.type === 'Invoice' 
                                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' 
                                                : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'}`}>
                                                {invoice.type}
                                            </span>
                                        </td>
                                        <td className="p-4">{new Date(invoice.date).toLocaleDateString()}</td>
                                        <td className="p-4">{invoice.customerName}</td>
                                        <td className="p-4 font-semibold">₹{invoice.totalBillAmount.toFixed(2)}</td>
                                        <td className="p-4">{invoice.modeOfPayment}</td>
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

export default Finance;