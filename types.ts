
export interface Product {
    id: string;
    name: string;
    price: number;
    description: string;
    gstRate: number;
}

export interface LineItem {
    id: string; // A unique ID for the line item itself (for React keys)
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    gstRate: number;
    totalPrice: number;
}

export interface Invoice {
    id?: string;
    invoiceId: string;
    type: 'Invoice' | 'Estimation';
    date: string; // ISO string
    companyName: string;
    companyAddress: string;
    customerName: string;
    mobileNumber: string;
    customerAddress: string;
    lineItems: Omit<LineItem, 'id'>[];
    discountPercentage: number;
    totalBillAmount: number;
    modeOfPayment: 'UPI' | 'Bank Transfer' | 'Cash' | '';
    transactionId?: string;
    userId: string;
    isOffline?: boolean;
}

export type UserRole = 'Admin' | 'Manager' | 'Finance Manager' | 'Executive';

export interface User {
    id?: string;
    uid: string;
    displayName: string | null;
    role: UserRole;
}