
import React, { useState, useEffect } from 'react';
import { onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { usersCollection } from '../services/firebase';
import type { User, UserRole } from '../types';
import { useAuth } from '../contexts/AuthContext';


const UserModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (userData: Omit<User, 'id' | 'uid'>) => void;
    userToEdit: User | null;
}> = ({ isOpen, onClose, onSave, userToEdit }) => {
    const [displayName, setDisplayName] = useState('');
    const [role, setRole] = useState<UserRole>('Executive');
    
    const roles: UserRole[] = ['Admin', 'Manager', 'Finance Manager', 'Executive'];

    useEffect(() => {
        if (userToEdit) {
            setDisplayName(userToEdit.displayName || '');
            setRole(userToEdit.role);
        } else {
            setDisplayName('');
            setRole('Executive');
        }
    }, [userToEdit, isOpen]);

    if (!isOpen) return null;
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ displayName, role });
    };

    const inputClasses = "w-full p-3 border rounded-md bg-gray-50 dark:bg-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 focus:ring-primary-500 focus:border-primary-500";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-md">
                <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">{userToEdit ? 'Edit User' : 'Add New User'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" placeholder="Display Name" value={displayName} onChange={e => setDisplayName(e.target.value)} className={inputClasses} required />
                    <div>
                        <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Role</label>
                        <select id="role" value={role} onChange={e => setRole(e.target.value as UserRole)} className={`${inputClasses} mt-1`}>
                            {roles.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-6 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">{userToEdit ? 'Update' : 'Save'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const Users: React.FC = () => {
    const { role, user: authUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [userToEdit, setUserToEdit] = useState<User | null>(null);

    useEffect(() => {
        const unsubscribe = onSnapshot(usersCollection, (snapshot) => {
            const usersData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, uid: doc.data().uid || doc.id }));
            setUsers(usersData);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleSaveUser = async (userData: Omit<User, 'id' | 'uid'>) => {
        if (role !== 'Admin' || !authUser) return;

        try {
            if (userToEdit) {
                const userDoc = doc(usersCollection, userToEdit.id);
                await updateDoc(userDoc, { ...userData });
            } else {
                // In a real app, creating a user would involve Firebase Auth creation.
                // Here we simulate by creating a Firestore document with a placeholder UID.
                const newUid = `firestore-user-${Date.now()}`; 
                await addDoc(usersCollection, { ...userData, uid: newUid });
            }
            setIsModalOpen(false);
            setUserToEdit(null);
        } catch (error) {
            console.error("Error saving user:", error);
            alert("Failed to save user. Check console for details.");
        }
    };

    const handleDeleteUser = async (userId: string) => {
        if (role !== 'Admin') return;
        if (window.confirm('Are you sure you want to delete this user?')) {
            try {
                await deleteDoc(doc(usersCollection, userId));
            } catch (error) {
                console.error("Error deleting user:", error);
                alert("Failed to delete user. Check console for details.");
            }
        }
    };
    
    const openEditModal = (user: User) => {
        setUserToEdit(user);
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setUserToEdit(null);
        setIsModalOpen(true);
    };

    if (role !== 'Admin') {
        return (
            <div className="text-gray-900 dark:text-gray-100">
                <h1 className="text-3xl font-bold text-black dark:text-white mb-6">Access Denied</h1>
                <p>You do not have permission to view this page.</p>
            </div>
        );
    }

    return (
        <div>
            <UserModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveUser}
                userToEdit={userToEdit}
            />
            <div className="flex justify-between items-center mb-6">
                 <h1 className="text-3xl font-bold text-black dark:text-white">User Management</h1>
                <button onClick={openAddModal} className="bg-primary-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-700 transition-colors">
                    Add User
                </button>
            </div>
           
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                            <tr>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Display Name</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Role</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">User ID</th>
                                <th className="p-4 font-semibold text-gray-800 dark:text-gray-200">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-gray-800 dark:text-gray-300">
                            {loading ? (
                                <tr><td colSpan={4} className="text-center p-8">Loading users...</td></tr>
                            ) : users.length === 0 ? (
                                 <tr><td colSpan={4} className="text-center p-8 text-gray-500 dark:text-gray-400">No users found. Click 'Add User' to begin.</td></tr>
                            ) : (
                                users.map(user => (
                                    <tr key={user.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-4">{user.displayName || 'N/A'}</td>
                                        <td className="p-4">
                                            <span className="px-3 py-1 text-sm rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{user.role}</span>
                                        </td>
                                        <td className="p-4 font-mono text-sm">{user.uid}</td>
                                        <td className="p-4 flex gap-2">
                                            <button onClick={() => openEditModal(user)} className="text-blue-600 dark:text-blue-400 hover:underline">Edit</button>
                                            <button onClick={() => handleDeleteUser(user.id!)} className="text-red-600 dark:text-red-400 hover:underline">Delete</button>
                                        </td>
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

export default Users;