
import React from 'react';
import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Billing from './pages/Billing';
import Products from './pages/Products';
import Users from './pages/Users';
import Finance from './pages/Finance';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import type { UserRole } from './types';

// Icons
const BillingIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const ProductsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>;
const UsersIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21a6 6 0 00-9-5.197" /></svg>;
const FinanceIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>;
const LogoutIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>;
const ThemeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>;


const Sidebar: React.FC = () => {
    const { role, logout, user } = useAuth();
    const { theme, setTheme } = useTheme();
    
    const navLinkClasses = "flex items-center p-3 my-1 rounded-lg text-gray-100 hover:bg-primary-700 transition-colors";
    const activeNavLinkClasses = "bg-primary-600 font-semibold text-white";

    const canViewFinance = role === 'Admin' || role === 'Finance Manager';
    const canViewUsers = role === 'Admin';
    
    return (
        <aside className="w-64 bg-primary-900 text-white flex flex-col p-4">
            <div className="text-2xl font-bold mb-8 text-center border-b border-primary-700 pb-4">
                Bhagya Groups
                {role && <span className="block text-sm font-normal mt-1 opacity-75">{role}</span>}
            </div>
            <nav className="flex-1">
                <NavLink to="/billing" className={({ isActive }) => `${navLinkClasses} ${isActive ? activeNavLinkClasses : ''}`}>
                    <BillingIcon />
                    <span className="ml-3">Billing</span>
                </NavLink>
                <NavLink to="/products" className={({ isActive }) => `${navLinkClasses} ${isActive ? activeNavLinkClasses : ''}`}>
                    <ProductsIcon />
                    <span className="ml-3">Products</span>
                </NavLink>
                {canViewUsers && (
                    <NavLink to="/users" className={({ isActive }) => `${navLinkClasses} ${isActive ? activeNavLinkClasses : ''}`}>
                        <UsersIcon />
                        <span className="ml-3">Users</span>
                    </NavLink>
                )}
                {canViewFinance && (
                    <NavLink to="/finance" className={({ isActive }) => `${navLinkClasses} ${isActive ? activeNavLinkClasses : ''}`}>
                        <FinanceIcon />
                        <span className="ml-3">Finance</span>
                    </NavLink>
                )}
            </nav>
            <div className="space-y-2">
                <div className="px-3">
                     <label htmlFor="theme-select" className="sr-only">Select Theme</label>
                    <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                           <ThemeIcon/>
                        </div>
                        <select
                            id="theme-select"
                            value={theme}
                            onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                            className="w-full pl-10 pr-4 py-2 bg-primary-800 text-white rounded-md appearance-none focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                            <option value="light">Light Mode</option>
                            <option value="dark">Dark Mode</option>
                        </select>
                    </div>
                </div>
                <button onClick={logout} className={`${navLinkClasses} w-full`}>
                    <LogoutIcon />
                    <span className="ml-3">Logout</span>
                </button>
            </div>
        </aside>
    );
};

const MainContent: React.FC = () => {
    return (
         <div className="flex-1 flex flex-col bg-gray-100 dark:bg-gray-900 overflow-hidden">
            <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-4 md:p-8">
                <Routes>
                    <Route path="/billing" element={<Billing />} />
                    <Route path="/products" element={<Products />} />
                    <Route path="/users" element={<Users />} />
                    <Route path="/finance" element={<Finance />} />
                    <Route path="*" element={<Navigate to="/billing" replace />} />
                </Routes>
            </main>
        </div>
    )
};


const Login: React.FC = () => {
    const [username, setUsername] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState('');
    const { login } = useAuth();

    const handleLogin = async () => {
        setLoading(true);
        setError('');

        try {
            await login(username, password);
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
            <div className="p-8 bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full">
                <h1 className="text-3xl font-bold text-primary-800 dark:text-primary-400 mb-2 text-center">Bhagya Groups</h1>
                <p className="text-gray-600 dark:text-gray-400 mb-6 text-center">Billing & Inventory System</p>
                
                <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                required
                                autoFocus
                            />
                        </div>
                        <div>
                            <label htmlFor="password"  className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                             <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                required
                            />
                        </div>
                    </div>
                    
                    {error && <p className="text-red-500 dark:text-red-400 text-sm mt-4 text-center">{error}</p>}
                    
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-6 bg-primary-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-primary-700 disabled:bg-primary-400 transition-colors duration-300 flex justify-center items-center"
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
                 <div className="mt-4 text-xs text-gray-500 dark:text-gray-400 text-center">
                    <p>Hint: admin/admin123, manager/manager123, finance/finance123, exec/exec123</p>
                </div>
            </div>
        </div>
    );
};

const AppRoutes: React.FC = () => {
    const { loading, role } = useAuth();

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">Connecting to services...</div>;
    }

    return (
        <HashRouter>
             {role ? (
                 <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
                    <Sidebar />
                    <MainContent />
                </div>
             ) : (
                <Routes>
                    <Route path="*" element={<Login />} />
                </Routes>
            )}
        </HashRouter>
    );
};

const App: React.FC = () => {
    return (
        <ThemeProvider>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </ThemeProvider>
    );
};

export default App;
