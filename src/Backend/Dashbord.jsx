// import React, { useState, useEffect, useCallback } from 'react';
// import { useLocation, useNavigate } from 'react-router-dom';
// import axios from 'axios';
// import Header from './Header';
// import Sidebar from './Sidebar';
// import Footer from './Footer';
// import Users from './Users';
// import BlogSection from './BlogSection';
// import Investment from './Investment';
// import InvestmentBenefit from './InvestmentBenefit';
// import LuxurySection from './LuxurySection';
// import Testominal from './Testominal';
// import Events from './Events';
// import GallerySection from './GallerySection';
// import NoticeSection from './NoticeSection';
// import OwnerBenefit from './OwnerBenefit';
// import OwnerSection from './Ownersection';

// const API_BASE_URL = import.meta.env.VITE_BASE_URL;

// const Dashbord = () => {
//     const [isCollapsed, setIsCollapsed] = useState(false);
//     const [isDarkMode, setIsDarkMode] = useState(false);
//     const [dashboardStats, setDashboardStats] = useState({
//         totalUsers: 0,
//         totalEvents: 0,
//         totalGallery: 0,
//         totalBlogs: 0,
//         totalTestimonials: 0,
//         totalNotices: 0,
//         totalLuxuryItems: 0,
//         totalInvestmentBenifit: 0
//     });
//     const [recentActivities, setRecentActivities] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [authError, setAuthError] = useState(null);
//     const location = useLocation();
//     const navigate = useNavigate();

//     const theme = {
//         isDarkMode: isDarkMode,
//         bg: isDarkMode ? '#0f0f1a' : '#f8f9fc',
//         card: isDarkMode ? '#1a1a2e' : '#ffffff',
//         text: isDarkMode ? '#e9ecef' : '#2c3e50',
//         textLight: isDarkMode ? '#a0a0a0' : '#6c757d',
//         border: isDarkMode ? '#2d2d3d' : '#e9ecef',
//         sidebarText: isDarkMode ? '#b2bec3' : '#3e4b5b',
//         gridColor: isDarkMode ? '#2d3436' : '#f5f5f5',
//         primary: '#5e2e10',
//         primaryGradient: 'linear-gradient(135deg, #5e2e10 0%, #8B4513 100%)',
//         success: '#10b981',
//         warning: '#f59e0b',
//         danger: '#ef4444',
//         info: '#3b82f6'
//     };

//     const [activeView, setActiveView] = useState('dashboard');

//     // Get authentication headers
//     const getAuthHeaders = useCallback(() => {
//         const token = localStorage.getItem('token');
//         const role = localStorage.getItem('Role') || 'admin';
        
//         return {
//             'Authorization': `Bearer ${token}`,
//             'Role': role,
//             'Content-Type': 'application/json'
//         };
//     }, []);

//     // Check if user is authenticated
//     const checkAuth = useCallback(() => {
//         const token = localStorage.getItem('token');
//         if (!token) {
//             setAuthError("Please login to access dashboard");
//             setTimeout(() => navigate('/login'), 2000);
//             return false;
//         }
//         return true;
//     }, [navigate]);

//     // Handle API errors
//     const handleApiError = useCallback((error) => {
//         if (error.response?.status === 401) {
//             localStorage.removeItem('token');
//             localStorage.removeItem('Role');
//             setAuthError("Session expired. Please login again.");
//             setTimeout(() => navigate('/login'), 2000);
//             return true;
//         }
//         return false;
//     }, [navigate]);

//     // Fetch dashboard statistics with authentication
//     const fetchDashboardStats = async () => {
//         if (!checkAuth()) return;
        
//         setLoading(true);
//         setAuthError(null);
        
//         try {
//             const headers = getAuthHeaders();
            
//             // Fetch all counts from different endpoints with auth headers
//             const [
//                 usersRes,
//                 eventsRes,
//                 galleryRes,
//                 blogsRes,
//                 testimonialsRes,
//                 noticesRes,
//                 luxuryRes,
//                 investmentBenefitRes
//             ] = await Promise.all([
//                 axios.get(`${API_BASE_URL}/users`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 }),
//                 axios.get(`${API_BASE_URL}/events/all`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 }),
//                 axios.get(`${API_BASE_URL}/gallery`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { length: 0 } };
//                 }),
//                 axios.get(`${API_BASE_URL}/blogs`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 }),
//                 axios.get(`${API_BASE_URL}/get-testimonials`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 }),
//                 axios.get(`${API_BASE_URL}/notices`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 }),
//                 axios.get(`${API_BASE_URL}/luxury-items`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 }),
//                 axios.get(`${API_BASE_URL}/get-investment-benefits`, { headers }).catch((err) => {
//                     if (err.response?.status === 401) handleApiError(err);
//                     return { data: { data: { total: 0 } } };
//                 })
//             ]);

//             setDashboardStats({
//                 totalUsers: usersRes.data?.data?.total || usersRes.data?.data?.length || 0,
//                 totalEvents: eventsRes.data?.data?.total || eventsRes.data?.data?.length || 0,
//                 totalGallery: galleryRes.data?.length || 0,
//                 totalBlogs: blogsRes.data?.data?.total || blogsRes.data?.data?.length || 0,
//                 totalTestimonials: testimonialsRes.data?.data?.total || testimonialsRes.data?.data?.length || 0,
//                 totalNotices: noticesRes.data?.data?.total || noticesRes.data?.data?.length || 0,
//                 totalLuxuryItems: luxuryRes.data?.data?.total || luxuryRes.data?.data?.length || 0,
//                 totalInvestmentBenifit: investmentBenefitRes.data?.data?.total || investmentBenefitRes.data?.data?.length || 0
//             });

//             // Set recent activities
//             setRecentActivities([
//                 { id: 1, action: 'New user registered', time: '2 minutes ago', icon: '👤', color: '#10b981' },
//                 { id: 2, action: 'New blog post published', time: '1 hour ago', icon: '📝', color: '#3b82f6' },
//                 { id: 3, action: 'New gallery image added', time: '3 hours ago', icon: '🖼️', color: '#5e2e10' },
//                 { id: 4, action: 'New testimonial received', time: '5 hours ago', icon: '⭐', color: '#f59e0b' },
//                 { id: 5, action: 'Event booking completed', time: '1 day ago', icon: '📅', color: '#ef4444' }
//             ]);

//         } catch (error) {
//             console.error('Error fetching dashboard stats:', error);
//             if (!handleApiError(error)) {
//                 setAuthError("Failed to fetch dashboard data. Please try again.");
//             }
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         if (checkAuth()) {
//             fetchDashboardStats();
//             const interval = setInterval(fetchDashboardStats, 60000); // Refresh every minute
//             return () => clearInterval(interval);
//         }
//     }, []);

//     useEffect(() => {
//         const path = location.pathname.replace('/', '');
//         if (path && path !== 'dashboard') {
//             setActiveView(path);
//         } else {
//             setActiveView('dashboard');
//         }
//     }, [location]);

//     const toggleSidebar = () => setIsCollapsed(!isCollapsed);
//     const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

//     const styles = {
//         container: { backgroundColor: theme.bg, minHeight: '100vh', color: theme.text, transition: 'all 0.3s ease' },
//         sidebar: {
//             width: isCollapsed ? '80px' : '260px',
//             backgroundColor: theme.card,
//             height: '100vh',
//             position: 'sticky',
//             top: 0,
//             transition: 'width 0.3s ease',
//             borderRight: `1px solid ${theme.border}`,
//             zIndex: 1000,
//             overflowX: 'hidden'
//         },
//         mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
//         contentScroll: {
//             flexGrow: 1,
//             overflowY: 'auto',
//             padding: '24px',
//             display: 'flex',
//             flexDirection: 'column'
//         },
//         purpleIcon: { backgroundColor: '#5e2e10', color: 'white', padding: '8px', borderRadius: '8px', marginRight: '10px' },
//         statCard: {
//             backgroundColor: theme.card,
//             borderRadius: '16px',
//             padding: '20px',
//             border: `1px solid ${theme.border}`,
//             transition: 'all 0.3s ease',
//             cursor: 'default'
//         },
//         statIcon: { fontSize: '32px', marginBottom: '12px' },
//         statValue: { fontSize: '28px', fontWeight: '700', marginBottom: '4px' },
//         statLabel: { fontSize: '13px', color: theme.textLight },
//         activityItem: {
//             display: 'flex',
//             alignItems: 'center',
//             padding: '12px',
//             borderBottom: `1px solid ${theme.border}`,
//             transition: 'all 0.3s ease'
//         },
//         alert: {
//             padding: '12px 20px',
//             backgroundColor: 'rgba(94, 46, 16, 0.15)',
//             color: '#5e2e10',
//             borderRadius: '8px',
//             marginBottom: '20px',
//             fontWeight: '500'
//         }
//     };

//     const statCards = [
//         { key: 'totalUsers', label: 'Total Users', icon: '👥', bg: 'linear-gradient(135deg, #5e2e10 0%, #8B4513 100%)' },
//         { key: 'totalEvents', label: 'Total Events', icon: '📅', bg: 'linear-gradient(135deg, #10b981 0%, #064e3b 100%)' },
//         { key: 'totalGallery', label: 'Gallery Images', icon: '🖼️', bg: 'linear-gradient(135deg, #5e2e10 0%, #8B4513 100%)' },
//         { key: 'totalBlogs', label: 'Blog Posts', icon: '📝', bg: 'linear-gradient(135deg, #f59e0b 0%, #78350f 100%)' },
//         { key: 'totalTestimonials', label: 'Testimonials', icon: '⭐', bg: 'linear-gradient(135deg, #ef4444 0%, #7f1d1d 100%)' },
//         { key: 'totalNotices', label: 'Notices', icon: '📢', bg: 'linear-gradient(135deg, #06b6d4 0%, #164e63 100%)' },
//         { key: 'totalLuxuryItems', label: 'Luxury Items', icon: '💎', bg: 'linear-gradient(135deg, #ec4899 0%, #831843 100%)' },
//         { key: 'totalInvestmentBenifit', label: 'Investment Benefits', icon: '💰', bg: 'linear-gradient(135deg, #5e2e10 0%, #8B4513 100%)' }
//     ];

//     const renderContent = () => {
//         if (authError) {
//             return (
//                 <div style={styles.alert}>
//                     <i className="bi bi-exclamation-triangle-fill me-2"></i>
//                     {authError}
//                 </div>
//             );
//         }

//         switch (activeView) {
//             case 'users':
//                 return <Users theme={theme} />;
//             case 'owner':
//                 return <OwnerSection theme={theme} />;
//             case 'benefit':
//                 return <OwnerBenefit theme={theme} />;
//             case 'investment':
//                 return <Investment theme={theme} />;
//             case 'notices':
//                 return <NoticeSection theme={theme} />;
//             case 'gallery':
//                 return <GallerySection theme={theme} />;
//             case 'events':
//                 return <Events theme={theme} />;
//             case 'testimonials':
//                 return <Testominal theme={theme} />;
//             case 'luxury':
//                 return <LuxurySection theme={theme} />;
//             case 'investment-benefits':
//                 return <InvestmentBenefit theme={theme} />;
//             case 'blogs':
//                 return <BlogSection theme={theme} />;
//             case 'dashboard':
//             default:
//                 return (
//                     <div className="animate__animated animate__fadeIn">
//                         {/* Welcome Section */}
//                         <div className="mb-4 p-4 rounded-4" style={{
//                             background: theme.primaryGradient,
//                             color: 'white'
//                         }}>
//                             <div className="d-flex justify-content-between align-items-center">
//                                 <div>
//                                     <h2 className="mb-2">Welcome to Akashbari Resort Dashboard</h2>
//                                     <p className="mb-0 opacity-75">Manage your resort's content, users, and analytics all in one place</p>
//                                 </div>
//                                 <div style={{ fontSize: '48px' }}>
//                                     🏠
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Statistics Grid */}
//                         <div className="row g-4 mb-4">
//                             {statCards.map((stat) => (
//                                 <div className="col-xl-3 col-lg-4 col-md-6" key={stat.key}>
//                                     <div className="stat-card" style={styles.statCard}>
//                                         <div className="d-flex justify-content-between align-items-center">
//                                             <div>
//                                                 <div style={styles.statValue}>
//                                                     {loading ? '...' : dashboardStats[stat.key]}
//                                                 </div>
//                                                 <div style={styles.statLabel}>{stat.label}</div>
//                                             </div>
//                                             <div style={{
//                                                 width: '50px',
//                                                 height: '50px',
//                                                 borderRadius: '12px',
//                                                 background: stat.bg,
//                                                 display: 'flex',
//                                                 alignItems: 'center',
//                                                 justifyContent: 'center',
//                                                 fontSize: '24px'
//                                             }}>
//                                                 {stat.icon}
//                                             </div>
//                                         </div>
//                                     </div>
//                                 </div>
//                             ))}
//                         </div>

//                         <div className="row g-4">
//                             {/* Recent Activities */}
//                             <div className="col-lg-6">
//                                 <div className="card border-0 shadow-sm rounded-4" style={{ backgroundColor: theme.card }}>
//                                     <div className="card-header bg-transparent border-0 pt-4 px-4">
//                                         <h5 className="fw-bold mb-0">Recent Activities</h5>
//                                     </div>
//                                     <div className="card-body p-0">
//                                         {recentActivities.map((activity) => (
//                                             <div key={activity.id} style={styles.activityItem}>
//                                                 <div style={{
//                                                     width: '40px',
//                                                     height: '40px',
//                                                     borderRadius: '10px',
//                                                     background: `${activity.color}20`,
//                                                     display: 'flex',
//                                                     alignItems: 'center',
//                                                     justifyContent: 'center',
//                                                     marginRight: '12px'
//                                                 }}>
//                                                     <span style={{ fontSize: '20px' }}>{activity.icon}</span>
//                                                 </div>
//                                                 <div className="flex-grow-1">
//                                                     <div className="fw-semibold">{activity.action}</div>
//                                                     <div style={{ fontSize: '12px', color: theme.textLight }}>{activity.time}</div>
//                                                 </div>
//                                                 <div style={{ fontSize: '12px', color: activity.color }}>●</div>
//                                             </div>
//                                         ))}
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Quick Actions */}
//                             <div className="col-lg-6">
//                                 <div className="card border-0 shadow-sm rounded-4" style={{ backgroundColor: theme.card }}>
//                                     <div className="card-header bg-transparent border-0 pt-4 px-4">
//                                         <h5 className="fw-bold mb-0">⚡ Quick Actions</h5>
//                                         <p className="small mb-0 mt-1" style={{ color: theme.textLight }}>Quick access to important features</p>
//                                     </div>
//                                     <div className="card-body">
//                                         <div className="row g-3">
//                                             <div className="col-12 mb-2">
//                                                 <div className="d-flex justify-content-between align-items-center p-3 rounded-3" style={{
//                                                     background: `linear-gradient(135deg, ${theme.primary}15 0%, ${theme.primary}05 100%)`,
//                                                     border: `1px solid ${theme.primary}30`
//                                                 }}>
//                                                     <div>
//                                                         <span style={{ fontSize: '14px', color: theme.textLight }}>Today's Views</span>
//                                                         <h4 className="mb-0 fw-bold" style={{ color: theme.primary }}>1,234</h4>
//                                                     </div>
//                                                     <div>
//                                                         <span style={{ fontSize: '14px', color: theme.textLight }}>Total Clicks</span>
//                                                         <h4 className="mb-0 fw-bold" style={{ color: theme.primary }}>5.6K</h4>
//                                                     </div>
//                                                     <div style={{ fontSize: '32px' }}>📊</div>
//                                                 </div>
//                                             </div>
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 );
//         }
//     };

//     return (
//         <div style={styles.container} className="container-fluid p-0">
//             <style>
//                 {`
//                     .stat-card:hover {
//                         transform: translateY(-4px);
//                         box-shadow: 0 8px 25px rgba(94, 46, 16, 0.15);
//                     }
//                     .activity-item:hover {
//                         background: ${theme.bg};
//                         transform: translateX(5px);
//                     }
//                 `}
//             </style>
//             <div className="d-flex">
//                 <Sidebar
//                     theme={theme}
//                     isCollapsed={isCollapsed}
//                     activeView={activeView}
//                     setActiveView={setActiveView}
//                     styles={styles}
//                 />

//                 <div style={styles.mainArea} className="flex-grow-1">
//                     <Header
//                         theme={theme}
//                         isDarkMode={isDarkMode}
//                         toggleDarkMode={toggleDarkMode}
//                         toggleSidebar={toggleSidebar}
//                     />

//                     <div style={styles.contentScroll}>
//                         <div className="flex-grow-1">
//                             <h4 className="mb-4 text-capitalize d-flex align-items-center fw-bold">
//                                 <span style={styles.purpleIcon}>
//                                     <i className="bi bi-grid-fill"></i>
//                                 </span>
//                                 {activeView === 'dashboard' ? 'Dashboard Overview' : activeView.replace('-', ' ')}
//                             </h4>
//                             {renderContent()}
//                         </div>

//                         <div className="mt-4">
//                             <Footer theme={theme} />
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default Dashbord;



// import React, { useState, useEffect, useCallback } from 'react';
// import { useLocation, useNavigate } from 'react-router-dom';
// import axios from 'axios';
// import Header from './Header';
// import Sidebar from './Sidebar';
// import Footer from './Footer';
// import Users from './Users';
// import BlogSection from './BlogSection';
// import Investment from './Investment';
// import InvestmentBenefit from './InvestmentBenefit';
// import LuxurySection from './LuxurySection';
// import Testominal from './Testominal';
// import Events from './Events';
// import GallerySection from './GallerySection';
// import NoticeSection from './NoticeSection';
// import OwnerBenefit from './OwnerBenefit';
// import OwnerSection from './Ownersection';

// const API_BASE_URL = import.meta.env.VITE_BASE_URL;

// const STAT_CARDS = [
//     { key: 'totalUsers', label: 'Total Users', icon: 'bi-people-fill' },
//     { key: 'totalEvents', label: 'Total Events', icon: 'bi-calendar-event-fill' },
//     { key: 'totalGallery', label: 'Gallery Images', icon: 'bi-images' },
//     { key: 'totalBlogs', label: 'Blog Posts', icon: 'bi-newspaper' },
//     { key: 'totalTestimonials', label: 'Testimonials', icon: 'bi-star-fill' },
//     { key: 'totalNotices', label: 'Notices', icon: 'bi-megaphone-fill' },
//     { key: 'totalLuxuryItems', label: 'Luxury Items', icon: 'bi-gem' },
//     { key: 'totalInvestmentBenifit', label: 'Investment Benefits', icon: 'bi-piggy-bank-fill' }
// ];

// const RECENT_ACTIVITIES = [
//     { id: 1, action: 'New user registered', time: '2 minutes ago', icon: 'bi-person-plus-fill' },
//     { id: 2, action: 'New blog post published', time: '1 hour ago', icon: 'bi-newspaper' },
//     { id: 3, action: 'New gallery image added', time: '3 hours ago', icon: 'bi-images' },
//     { id: 4, action: 'New testimonial received', time: '5 hours ago', icon: 'bi-star-fill' },
//     { id: 5, action: 'Event booking completed', time: '1 day ago', icon: 'bi-calendar-check-fill' }
// ];

// const VIEW_COMPONENTS = {
//     users: Users,
//     owner: OwnerSection,
//     benefit: OwnerBenefit,
//     investment: Investment,
//     notices: NoticeSection,
//     gallery: GallerySection,
//     events: Events,
//     testimonials: Testominal,
//     luxury: LuxurySection,
//     'investment-benefits': InvestmentBenefit,
//     blogs: BlogSection
// };

// const Dashbord = () => {
//     const [isCollapsed, setIsCollapsed] = useState(false);
//     const [isDarkMode, setIsDarkMode] = useState(false);
//     const [dashboardStats, setDashboardStats] = useState({
//         totalUsers: 0, totalEvents: 0, totalGallery: 0, totalBlogs: 0,
//         totalTestimonials: 0, totalNotices: 0, totalLuxuryItems: 0, totalInvestmentBenifit: 0
//     });
//     const [loading, setLoading] = useState(true);
//     const [authError, setAuthError] = useState(null);
//     const [activeView, setActiveView] = useState('dashboard');

//     const location = useLocation();
//     const navigate = useNavigate();

//     const theme = {
//         isDarkMode,
//         bg: isDarkMode ? '#0a0a0a' : '#f5f5f5',
//         card: isDarkMode ? '#141414' : '#ffffff',
//         text: isDarkMode ? '#f5f5f5' : '#111111',
//         textLight: isDarkMode ? '#a3a3a3' : '#6b6b6b',
//         border: isDarkMode ? '#2b2b2b' : '#dcdcdc',
//         sidebarText: isDarkMode ? '#a3a3a3' : '#3e4b5b',
//         gridColor: isDarkMode ? '#2b2b2b' : '#f5f5f5'
//     };
//     const accent = theme.text;
//     const accentOn = theme.card;

//     const getAuthHeaders = useCallback(() => ({
//         Authorization: `Bearer ${localStorage.getItem('token')}`,
//         Role: localStorage.getItem('Role') || 'admin',
//         'Content-Type': 'application/json'
//     }), []);

//     const checkAuth = useCallback(() => {
//         if (!localStorage.getItem('token')) {
//             setAuthError('Please login to access dashboard');
//             setTimeout(() => navigate('/login'), 2000);
//             return false;
//         }
//         return true;
//     }, [navigate]);

//     const handleApiError = useCallback((error) => {
//         if (error.response?.status === 401) {
//             localStorage.removeItem('token');
//             localStorage.removeItem('Role');
//             setAuthError('Session expired. Please login again.');
//             setTimeout(() => navigate('/login'), 2000);
//             return true;
//         }
//         return false;
//     }, [navigate]);

//     const fetchDashboardStats = async () => {
//         if (!checkAuth()) return;
//         setLoading(true);
//         setAuthError(null);

//         try {
//             const headers = getAuthHeaders();
//             const safeGet = (url) => axios.get(url, { headers }).catch(err => {
//                 if (err.response?.status === 401) handleApiError(err);
//                 return { data: { data: { total: 0 }, length: 0 } };
//             });

//             const [usersRes, eventsRes, galleryRes, blogsRes, testimonialsRes, noticesRes, luxuryRes, investmentBenefitRes] =
//                 await Promise.all([
//                     safeGet(`${API_BASE_URL}/users`),
//                     safeGet(`${API_BASE_URL}/events/all`),
//                     safeGet(`${API_BASE_URL}/gallery`),
//                     safeGet(`${API_BASE_URL}/blogs`),
//                     safeGet(`${API_BASE_URL}/get-testimonials`),
//                     safeGet(`${API_BASE_URL}/notices`),
//                     safeGet(`${API_BASE_URL}/luxury-items`),
//                     safeGet(`${API_BASE_URL}/get-investment-benefits`)
//                 ]);

//             const count = (res) => res.data?.data?.total || res.data?.data?.length || res.data?.length || 0;

//             setDashboardStats({
//                 totalUsers: count(usersRes),
//                 totalEvents: count(eventsRes),
//                 totalGallery: count(galleryRes),
//                 totalBlogs: count(blogsRes),
//                 totalTestimonials: count(testimonialsRes),
//                 totalNotices: count(noticesRes),
//                 totalLuxuryItems: count(luxuryRes),
//                 totalInvestmentBenifit: count(investmentBenefitRes)
//             });
//         } catch (error) {
//             console.error('Error fetching dashboard stats:', error);
//             if (!handleApiError(error)) setAuthError('Failed to fetch dashboard data. Please try again.');
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         if (!checkAuth()) return;
//         fetchDashboardStats();
//         const interval = setInterval(fetchDashboardStats, 60000);
//         return () => clearInterval(interval);
//     }, []);

//     useEffect(() => {
//         const path = location.pathname.replace('/', '');
//         setActiveView(path && path !== 'dashboard' ? path : 'dashboard');
//     }, [location]);

//     const toggleSidebar = () => setIsCollapsed(!isCollapsed);
//     const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

//     const styles = {
//         container: { backgroundColor: theme.bg, minHeight: '100vh', color: theme.text },
//         sidebar: {
//             width: isCollapsed ? '80px' : '260px',
//             backgroundColor: theme.card,
//             height: '100vh',
//             position: 'sticky',
//             top: 0,
//             transition: 'width 0.3s ease',
//             borderRight: `1px solid ${theme.border}`,
//             zIndex: 1000,
//             overflowX: 'hidden'
//         },
//         mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
//         contentScroll: { flexGrow: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column' },
//         statCard: { backgroundColor: theme.card, borderRadius: '16px', padding: '20px', border: `1px solid ${theme.border}` },
//         statValue: { fontSize: '26px', fontWeight: 700, marginBottom: '4px', color: theme.text },
//         statLabel: { fontSize: '13px', color: theme.textLight },
//         activityItem: { display: 'flex', alignItems: 'center', padding: '12px', borderBottom: `1px solid ${theme.border}` },
//         alert: { padding: '12px 20px', border: `1px solid ${theme.border}`, backgroundColor: theme.card, color: theme.text, borderRadius: '8px', marginBottom: '20px', fontWeight: 500 }
//     };

//     const renderContent = () => {
//         if (authError) {
//             return (
//                 <div style={styles.alert}>
//                     <i className="bi bi-exclamation-triangle-fill me-2"></i>{authError}
//                 </div>
//             );
//         }

//         const ViewComponent = VIEW_COMPONENTS[activeView];
//         if (ViewComponent) return <ViewComponent theme={theme} />;

//         return (
//             <div>
//                 {/* Welcome Section */}
//                 <div className="mb-4 p-4 rounded-4 d-flex justify-content-between align-items-center" style={{ backgroundColor: accent, color: accentOn }}>
//                     <div>
//                         <h2 className="mb-2">Welcome to Akashbari Resort Dashboard</h2>
//                         <p className="mb-0 opacity-75">Manage your resort's content, users, and analytics all in one place</p>
//                     </div>
//                     <i className="bi bi-house-door-fill" style={{ fontSize: '44px' }}></i>
//                 </div>

//                 {/* Statistics Grid */}
//                 <div className="row g-4 mb-4">
//                     {STAT_CARDS.map(stat => (
//                         <div className="col-xl-3 col-lg-4 col-md-6" key={stat.key}>
//                             <div className="stat-card" style={styles.statCard}>
//                                 <div className="d-flex justify-content-between align-items-center">
//                                     <div>
//                                         <div style={styles.statValue}>{loading ? '...' : dashboardStats[stat.key]}</div>
//                                         <div style={styles.statLabel}>{stat.label}</div>
//                                     </div>
//                                     <div style={{
//                                         width: '48px', height: '48px', borderRadius: '12px',
//                                         border: `1px solid ${theme.border}`, display: 'flex',
//                                         alignItems: 'center', justifyContent: 'center', fontSize: '20px', color: theme.text
//                                     }}>
//                                         <i className={`bi ${stat.icon}`}></i>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>
//                     ))}
//                 </div>

//                 <div className="row g-4">
//                     {/* Recent Activities */}
//                     <div className="col-lg-6">
//                         <div className="card border-0 rounded-4" style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}` }}>
//                             <div className="card-header bg-transparent border-0 pt-4 px-4">
//                                 <h5 className="fw-bold mb-0" style={{ color: theme.text }}>Recent Activities</h5>
//                             </div>
//                             <div className="card-body p-0">
//                                 {RECENT_ACTIVITIES.map(activity => (
//                                     <div key={activity.id} className="activity-item" style={styles.activityItem}>
//                                         <div style={{
//                                             width: '40px', height: '40px', borderRadius: '10px',
//                                             border: `1px solid ${theme.border}`, display: 'flex',
//                                             alignItems: 'center', justifyContent: 'center', marginRight: '12px', color: theme.text
//                                         }}>
//                                             <i className={`bi ${activity.icon}`}></i>
//                                         </div>
//                                         <div className="flex-grow-1">
//                                             <div className="fw-semibold" style={{ color: theme.text }}>{activity.action}</div>
//                                             <div style={{ fontSize: '12px', color: theme.textLight }}>{activity.time}</div>
//                                         </div>
//                                     </div>
//                                 ))}
//                             </div>
//                         </div>
//                     </div>

//                     {/* Quick Actions */}
//                     <div className="col-lg-6">
//                         <div className="card border-0 rounded-4" style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}` }}>
//                             <div className="card-header bg-transparent border-0 pt-4 px-4">
//                                 <h5 className="fw-bold mb-0" style={{ color: theme.text }}>
//                                     <i className="bi bi-lightning-charge-fill me-2"></i>Quick Actions
//                                 </h5>
//                                 <p className="small mb-0 mt-1" style={{ color: theme.textLight }}>Quick access to important features</p>
//                             </div>
//                             <div className="card-body">
//                                 <div className="d-flex justify-content-between align-items-center p-3 rounded-3" style={{ border: `1px solid ${theme.border}` }}>
//                                     <div>
//                                         <span style={{ fontSize: '14px', color: theme.textLight }}>Today's Views</span>
//                                         <h4 className="mb-0 fw-bold" style={{ color: theme.text }}>1,234</h4>
//                                     </div>
//                                     <div>
//                                         <span style={{ fontSize: '14px', color: theme.textLight }}>Total Clicks</span>
//                                         <h4 className="mb-0 fw-bold" style={{ color: theme.text }}>5.6K</h4>
//                                     </div>
//                                     <i className="bi bi-bar-chart-fill" style={{ fontSize: '28px', color: theme.text }}></i>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         );
//     };

//     return (
//         <div style={styles.container} className="container-fluid p-0">
//             <style>{`
//                 .stat-card:hover { transform: translateY(-4px); box-shadow: 0 8px 20px rgba(0,0,0,0.08); }
//                 .stat-card { transition: all 0.2s ease; }
//                 .activity-item:hover { background: ${theme.bg}; transform: translateX(4px); }
//                 .activity-item { transition: all 0.2s ease; }
//             `}</style>
//             <div className="d-flex">
//                 <Sidebar theme={theme} isCollapsed={isCollapsed} activeView={activeView} setActiveView={setActiveView} styles={styles} />

//                 <div style={styles.mainArea} className="flex-grow-1">
//                     <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} toggleSidebar={toggleSidebar} />

//                     <div style={styles.contentScroll}>
//                         <div className="flex-grow-1">
//                             <h4 className="mb-4 text-capitalize d-flex align-items-center fw-bold" style={{ color: theme.text }}>
//                                 <span style={{ backgroundColor: accent, color: accentOn, padding: '8px', borderRadius: '8px', marginRight: '10px' }}>
//                                     <i className="bi bi-grid-fill"></i>
//                                 </span>
//                                 {activeView === 'dashboard' ? 'Dashboard Overview' : activeView.replace('-', ' ')}
//                             </h4>
//                             {renderContent()}
//                         </div>

//                         <div className="mt-4">
//                             <Footer theme={theme} />
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default Dashbord;



import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    Legend
} from 'chart.js';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';
import Users from './Users';
import BlogSection from './BlogSection';
import Investment from './Investment';
import InvestmentBenefit from './InvestmentBenefit';
import LuxurySection from './LuxurySection';
import Testominal from './Testominal';
import Events from './Events';
import GallerySection from './GallerySection';
import NoticeSection from './NoticeSection';
import OwnerBenefit from './OwnerBenefit';
import OwnerSection from './Ownersection';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const API_BASE_URL = import.meta.env.VITE_BASE_URL;
const REFRESH_MS = 60000;

/**
 * Dashboard এ যে যে data আসে।
 * path = sidebar এর route (card এ click করলে ওই page এ যাবে)
 */
const SOURCES = [
    { key: 'users', label: 'Users', single: 'user', url: '/users', icon: 'bi-people-fill', path: '/users' },
    { key: 'events', label: 'Events', single: 'event', url: '/admin-events', icon: 'bi-calendar-event-fill', path: '/admin-events' },
    { key: 'gallery', label: 'Gallery Images', single: 'gallery image', url: '/gallery', icon: 'bi-images', path: '/gallery' },
    { key: 'blogs', label: 'Blog Posts', single: 'blog post', url: '/blogs', icon: 'bi-newspaper', path: '/blogs' },
    { key: 'testimonials', label: 'Testimonials', single: 'testimonial', url: '/get-testimonials', icon: 'bi-star-fill', path: '/testimonials' },
    { key: 'notices', label: 'Notices', single: 'notice', url: '/notices', icon: 'bi-megaphone-fill', path: '/notices' },
    { key: 'luxury', label: 'Luxury Items', single: 'luxury item', url: '/luxury-items', icon: 'bi-gem', path: '/luxury' },
    { key: 'benefits', label: 'Investment Benefits', single: 'investment benefit', url: '/get-investment-benefits', icon: 'bi-piggy-bank-fill', path: '/investment-benefits' }
];

const VIEW_COMPONENTS = {
    users: Users,
    owner: OwnerSection,
    benefit: OwnerBenefit,
    investment: Investment,
    notices: NoticeSection,
    gallery: GallerySection,
    events: Events,
    testimonials: Testominal,
    luxury: LuxurySection,
    'investment-benefits': InvestmentBenefit,
    blogs: BlogSection
};

/* ================= Helpers ================= */

/** বিভিন্ন API এর response থেকে list বের করা (array / paginated / nested) */
const extractList = (body) => {
    if (Array.isArray(body)) return body;
    if (!body || typeof body !== 'object') return [];
    if (Array.isArray(body.data)) return body.data;
    if (body.data && Array.isArray(body.data.data)) return body.data.data;
    if (body.data && typeof body.data === 'object') {
        const firstArray = Object.values(body.data).find(Array.isArray);
        if (firstArray) return firstArray;
    }
    const firstArray = Object.values(body).find(Array.isArray);
    return firstArray || [];
};

/** মোট কয়টা — paginated হলে total, নাহলে list এর length */
const extractTotal = (body, list) => {
    const candidates = [
        body?.pagination?.total, body?.meta?.total, body?.total,
        body?.data?.total, body?.data?.meta?.total, body?.data?.pagination?.total
    ];
    const total = candidates.find((v) => Number.isFinite(Number(v)) && v !== null && v !== undefined);
    return total !== undefined ? Number(total) : list.length;
};

const getDate = (item) => {
    const raw = item?.created_at || item?.createdAt || item?.date || item?.updated_at;
    if (!raw) return null;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
};

const getTitle = (item) =>
    item?.title || item?.name || item?.heading || item?.client_name || item?.clientName ||
    item?.username || item?.caption || item?.email || item?.mainTitle || 'Untitled';

const timeAgo = (date) => {
    if (!date) return '';
    const s = Math.floor((Date.now() - date.getTime()) / 1000);
    if (s < 60) return 'just now';
    const units = [
        ['year', 31536000], ['month', 2592000], ['week', 604800],
        ['day', 86400], ['hour', 3600], ['minute', 60]
    ];
    for (const [name, sec] of units) {
        const v = Math.floor(s / sec);
        if (v >= 1) return `${v} ${name}${v > 1 ? 's' : ''} ago`;
    }
    return 'just now';
};

const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
};

const isThisMonth = (d) => {
    if (!d) return false;
    const n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
};

const daysLeft = (date) => {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const days = Math.round((start - today) / 86400000);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `in ${days} days`;
};

const Skeleton = ({ w = '60%', h = 14 }) => (
    <div className="db-skeleton" style={{ width: w, height: h }} />
);

const SectionCard = ({ style, title, icon, subtitle, action, children, bodyClass = '' }) => (
    <div className="db-card h-100" style={style}>
        <div className="db-card-head">
            <div>
                <h5 className="db-card-title"><i className={`bi ${icon} me-2`}></i>{title}</h5>
                {subtitle && <p className="db-card-sub">{subtitle}</p>}
            </div>
            {action}
        </div>
        <div className={`db-card-body ${bodyClass}`}>{children}</div>
    </div>
);

/* ================= Component ================= */
const Dashbord = () => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [data, setData] = useState({});           // key -> { list, total }
    const [loading, setLoading] = useState(true);   // প্রথমবার load
    const [refreshing, setRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [authError, setAuthError] = useState(null);
    const [failed, setFailed] = useState([]);       // কোন API load হয়নি
    const [activeView, setActiveView] = useState('dashboard');

    const location = useLocation();
    const navigate = useNavigate();
    const firstLoad = useRef(true);

    const theme = {
        isDarkMode,
        bg: isDarkMode ? '#0a0a0a' : '#f5f5f5',
        card: isDarkMode ? '#141414' : '#ffffff',
        text: isDarkMode ? '#f5f5f5' : '#111111',
        textLight: isDarkMode ? '#a3a3a3' : '#6b6b6b',
        border: isDarkMode ? '#2b2b2b' : '#dcdcdc',
        sidebarText: isDarkMode ? '#a3a3a3' : '#3e4b5b',
        gridColor: isDarkMode ? '#2b2b2b' : '#f5f5f5'
    };
    const accent = theme.text;
    const accentOn = theme.card;
    const soft = isDarkMode ? '#1f1f1f' : '#f3f3f3';

    const getAuthHeaders = useCallback(() => ({
        Authorization: `Bearer ${localStorage.getItem('token')}`,
        Role: localStorage.getItem('Role') || 'admin',
        Accept: 'application/json'
    }), []);

    const checkAuth = useCallback(() => {
        if (!localStorage.getItem('token')) {
            setAuthError('Please login to access dashboard');
            setTimeout(() => navigate('/login'), 2000);
            return false;
        }
        return true;
    }, [navigate]);

    const handleUnauthorized = useCallback(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('Role');
        setAuthError('Session expired. Please login again.');
        setTimeout(() => navigate('/login'), 2000);
    }, [navigate]);

    const fetchDashboard = useCallback(async () => {
        if (!checkAuth()) return;
        if (firstLoad.current) setLoading(true);
        else setRefreshing(true);

        const headers = getAuthHeaders();
        let unauthorized = false;

        const results = await Promise.all(SOURCES.map(async (src) => {
            try {
                const res = await axios.get(`${API_BASE_URL}${src.url}`, { headers });
                const list = extractList(res.data);
                return { key: src.key, ok: true, list, total: extractTotal(res.data, list) };
            } catch (err) {
                if (err.response?.status === 401) unauthorized = true;
                return { key: src.key, ok: false, list: [], total: 0 };
            }
        }));

        if (unauthorized) {
            handleUnauthorized();
        } else {
            const next = {};
            results.forEach((r) => { next[r.key] = { list: r.list, total: r.total }; });
            setData(next);
            setFailed(results.filter((r) => !r.ok).map((r) => r.key));
            setLastUpdated(new Date());
            setAuthError(null);
        }

        firstLoad.current = false;
        setLoading(false);
        setRefreshing(false);
    }, [checkAuth, getAuthHeaders, handleUnauthorized]);

    useEffect(() => {
        if (!checkAuth()) return undefined;
        fetchDashboard();
        const interval = setInterval(fetchDashboard, REFRESH_MS);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const path = location.pathname.replace('/', '');
        setActiveView(path && path !== 'dashboard' ? path : 'dashboard');
    }, [location]);

    /* ---------- Derived (real) data ---------- */

    // প্রতিটা card: মোট + এই মাসে নতুন কয়টা
    const stats = useMemo(() => SOURCES.map((src) => {
        const d = data[src.key] || { list: [], total: 0 };
        return {
            ...src,
            total: d.total,
            thisMonth: d.list.filter((item) => isThisMonth(getDate(item))).length,
            failed: failed.includes(src.key)
        };
    }), [data, failed]);

    const totalContent = stats.reduce((sum, s) => sum + (s.key === 'users' ? 0 : s.total), 0);
    const newThisMonth = stats.reduce((sum, s) => sum + s.thisMonth, 0);

    // সব জায়গার সর্বশেষ যোগ হওয়া জিনিস
    const recentActivities = useMemo(() => {
        const all = [];
        SOURCES.forEach((src) => {
            (data[src.key]?.list || []).forEach((item) => {
                const date = getDate(item);
                if (date) all.push({ id: `${src.key}-${item.id ?? getTitle(item)}`, src, title: getTitle(item), date });
            });
        });
        return all.sort((a, b) => b.date - a.date).slice(0, 7);
    }, [data]);

    // সামনের event গুলো
    const upcomingEvents = useMemo(() => {
        const now = new Date();
        return (data.events?.list || [])
            .map((e) => ({
                ...e,
                _start: new Date(e.event_datetime),
                _end: e.end_datetime ? new Date(e.end_datetime) : null
            }))
            .filter((e) => !Number.isNaN(e._start.getTime()) && (e._end && !Number.isNaN(e._end.getTime()) ? e._end : e._start) >= now)
            .sort((a, b) => a._start - b._start)
            .slice(0, 5);
    }, [data]);

    // গত ৬ মাসে প্রতি মাসে কয়টা জিনিস যোগ হয়েছে
    const monthly = useMemo(() => {
        const now = new Date();
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
            return { y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleString('en-US', { month: 'short' }), total: 0, bySource: {} };
        });
        SOURCES.forEach((src) => {
            (data[src.key]?.list || []).forEach((item) => {
                const d = getDate(item);
                if (!d) return;
                const bucket = months.find((b) => b.y === d.getFullYear() && b.m === d.getMonth());
                if (bucket) {
                    bucket.total += 1;
                    bucket.bySource[src.label] = (bucket.bySource[src.label] || 0) + 1;
                }
            });
        });
        return months;
    }, [data]);

    const hasMonthlyData = monthly.some((m) => m.total > 0);

    const chartData = {
        labels: monthly.map((m) => m.label),
        datasets: [{
            label: 'Items added',
            data: monthly.map((m) => m.total),
            backgroundColor: monthly.map((_, i) => (i === monthly.length - 1 ? accent : (isDarkMode ? '#3a3a3a' : '#cfcfcf'))),
            hoverBackgroundColor: accent,
            borderRadius: 8,
            maxBarThickness: 46
        }]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: theme.card,
                titleColor: theme.text,
                bodyColor: theme.text,
                footerColor: theme.textLight,
                borderColor: theme.border,
                borderWidth: 1,
                padding: 12,
                displayColors: false,
                callbacks: {
                    title: (items) => {
                        const m = monthly[items[0].dataIndex];
                        return `${m.label} ${m.y}`;
                    },
                    label: (ctx) => `${ctx.raw} item${ctx.raw === 1 ? '' : 's'} added`,
                    footer: (items) => {
                        const m = monthly[items[0].dataIndex];
                        return Object.entries(m.bySource).map(([k, v]) => `${k}: ${v}`);
                    }
                }
            }
        },
        scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: theme.textLight } },
            y: {
                beginAtZero: true,
                grid: { color: theme.border },
                border: { display: false },
                ticks: { color: theme.textLight, precision: 0, maxTicksLimit: 5 }
            }
        }
    };

    // কোন section এ কত content (users বাদে)
    const distribution = stats
        .filter((s) => s.key !== 'users')
        .sort((a, b) => b.total - a.total);
    const maxDist = Math.max(1, ...distribution.map((s) => s.total));

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

    const styles = {
        container: { backgroundColor: theme.bg, minHeight: '100vh', color: theme.text },
        mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
        contentScroll: { flexGrow: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column' },
        card: { backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px' },
        alert: { padding: '12px 20px', border: `1px solid ${theme.border}`, backgroundColor: theme.card, color: theme.text, borderRadius: '8px', marginBottom: '20px', fontWeight: 500 }
    };

    const renderDashboard = () => (
        <div>
            {/* ---------- Welcome ---------- */}
            <div className="db-hero">
                <div className="db-hero-text">
                    <p className="db-hero-date">
                        {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                    <h2 className="db-hero-title">{greeting()}, welcome back</h2>
                    <p className="db-hero-sub">
                        Akashbari Resort has <b>{loading ? '…' : totalContent}</b> published items
                        {' '}and <b>{loading ? '…' : (data.users?.total ?? 0)}</b> users.
                        {!loading && newThisMonth > 0 && <> <b>{newThisMonth}</b> new this month.</>}
                    </p>
                </div>
                <div className="db-hero-side">
                    <button type="button" className="db-refresh" onClick={fetchDashboard} disabled={loading || refreshing}>
                        <i className={`bi bi-arrow-clockwise ${refreshing ? 'db-spin' : ''}`}></i>
                        {refreshing ? 'Refreshing…' : 'Refresh'}
                    </button>
                    {lastUpdated && (
                        <span className="db-updated">
                            Updated {lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    )}
                </div>
            </div>

            {failed.length > 0 && !loading && (
                <div className="db-warning">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    Could not load: {failed.map((k) => SOURCES.find((s) => s.key === k)?.label).join(', ')}
                </div>
            )}

            {/* ---------- Stat cards ---------- */}
            <div className="row g-3 mb-4">
                {stats.map((s) => (
                    <div className="col-6 col-md-4 col-xl-3" key={s.key}>
                        <button type="button" className="db-stat" onClick={() => navigate(s.path)} title={`Open ${s.label}`}>
                            <div className="db-stat-top">
                                <span className="db-stat-icon"><i className={`bi ${s.icon}`}></i></span>
                                <i className="bi bi-arrow-up-right db-stat-go"></i>
                            </div>
                            {loading ? (
                                <><Skeleton w="45%" h={26} /><div style={{ height: 8 }} /><Skeleton w="70%" /></>
                            ) : (
                                <>
                                    <div className="db-stat-value">{s.failed ? '—' : s.total.toLocaleString('en-IN')}</div>
                                    <div className="db-stat-label">{s.label}</div>
                                    <div className={`db-stat-trend ${s.thisMonth > 0 ? 'is-up' : ''}`}>
                                        {s.thisMonth > 0
                                            ? <><i className="bi bi-arrow-up-short"></i>{s.thisMonth} new this month</>
                                            : 'No new this month'}
                                    </div>
                                </>
                            )}
                        </button>
                    </div>
                ))}
            </div>

            {/* ---------- Chart + Distribution ---------- */}
            <div className="row g-4 mb-4">
                <div className="col-lg-8">
                    <SectionCard
                        style={styles.card}
                        title="Content Activity"
                        icon="bi-bar-chart-fill"
                        subtitle="New items added across all sections · last 6 months"
                    >
                        {loading ? (
                            <div className="db-chart"><Skeleton w="100%" h={240} /></div>
                        ) : hasMonthlyData ? (
                            <div className="db-chart"><Bar data={chartData} options={chartOptions} /></div>
                        ) : (
                            <div className="db-empty"><i className="bi bi-bar-chart"></i>No dated content in the last 6 months</div>
                        )}
                    </SectionCard>
                </div>

                <div className="col-lg-4">
                    <SectionCard style={styles.card} title="Content Overview" icon="bi-pie-chart-fill" subtitle="Items in each section">
                        {loading ? (
                            [1, 2, 3, 4, 5].map((i) => <div key={i} className="mb-3"><Skeleton w="100%" h={10} /></div>)
                        ) : (
                            <div className="db-dist">
                                {distribution.map((s) => (
                                    <button type="button" key={s.key} className="db-dist-row" onClick={() => navigate(s.path)}>
                                        <div className="db-dist-head">
                                            <span><i className={`bi ${s.icon} me-2`}></i>{s.label}</span>
                                            <b>{s.failed ? '—' : s.total}</b>
                                        </div>
                                        <div className="db-dist-track">
                                            <div className="db-dist-bar" style={{ width: `${(s.total / maxDist) * 100}%` }} />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </SectionCard>
                </div>
            </div>

            {/* ---------- Upcoming events + Recent activity ---------- */}
            <div className="row g-4">
                <div className="col-lg-6">
                    <SectionCard
                        style={styles.card}
                        title="Upcoming Events"
                        icon="bi-calendar-week-fill"
                        subtitle="Next events on the calendar"
                        action={<button type="button" className="db-link" onClick={() => navigate('/events')}>View all</button>}
                        bodyClass="p-0"
                    >
                        {loading ? (
                            <div className="p-3">{[1, 2, 3].map((i) => <div key={i} className="mb-3"><Skeleton w="100%" h={44} /></div>)}</div>
                        ) : upcomingEvents.length === 0 ? (
                            <div className="db-empty"><i className="bi bi-calendar-x"></i>No upcoming events</div>
                        ) : (
                            upcomingEvents.map((e) => {
                                const running = e._start <= new Date();
                                return (
                                    <div key={e.id} className="db-row">
                                        <div className="db-datebox">
                                            <span className="db-datebox-day">{e._start.getDate()}</span>
                                            <span className="db-datebox-mon">{e._start.toLocaleString('en-US', { month: 'short' })}</span>
                                        </div>
                                        <div className="db-row-main">
                                            <div className="db-row-title">{e.title}</div>
                                            <div className="db-row-meta">
                                                <span><i className="bi bi-clock me-1"></i>{e._start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                                                {e.venue && <span><i className="bi bi-geo-alt me-1"></i>{e.venue}</span>}
                                                {e.eventType && <span><i className="bi bi-tag me-1"></i>{e.eventType}</span>}
                                            </div>
                                        </div>
                                        <span className={`db-pill ${running ? 'is-live' : ''}`}>
                                            {running ? 'Running' : daysLeft(e._start)}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </SectionCard>
                </div>

                <div className="col-lg-6">
                    <SectionCard
                        style={styles.card}
                        title="Recent Activity"
                        icon="bi-activity"
                        subtitle="Latest content added to the site"
                        bodyClass="p-0"
                    >
                        {loading ? (
                            <div className="p-3">{[1, 2, 3, 4].map((i) => <div key={i} className="mb-3"><Skeleton w="100%" h={36} /></div>)}</div>
                        ) : recentActivities.length === 0 ? (
                            <div className="db-empty"><i className="bi bi-inbox"></i>No recent activity</div>
                        ) : (
                            recentActivities.map((a) => (
                                <button type="button" key={a.id} className="db-row db-row-btn" onClick={() => navigate(a.src.path)}>
                                    <span className="db-row-icon"><i className={`bi ${a.src.icon}`}></i></span>
                                    <div className="db-row-main">
                                        <div className="db-row-title">{a.title}</div>
                                        <div className="db-row-meta">
                                            <span>New {a.src.single}</span>
                                            <span>·</span>
                                            <span title={a.date.toLocaleString()}>{timeAgo(a.date)}</span>
                                        </div>
                                    </div>
                                    <i className="bi bi-chevron-right db-row-arrow"></i>
                                </button>
                            ))
                        )}
                    </SectionCard>
                </div>
            </div>
        </div>
    );

    const renderContent = () => {
        if (authError) {
            return (
                <div style={styles.alert}>
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>{authError}
                </div>
            );
        }
        const ViewComponent = VIEW_COMPONENTS[activeView];
        if (ViewComponent) return <ViewComponent theme={theme} />;
        return renderDashboard();
    };

    return (
        <div style={styles.container} className="container-fluid p-0">
            <style>{`
                /* ---------- Hero ---------- */
                .db-hero {
                    display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px;
                    background: ${accent}; color: ${accentOn};
                    border-radius: 20px; padding: 26px 28px; margin-bottom: 20px;
                }
                .db-hero-date { margin: 0 0 6px; font-size: 13px; opacity: .65; }
                .db-hero-title { margin: 0 0 6px; font-size: 26px; font-weight: 700; }
                .db-hero-sub { margin: 0; font-size: 14px; opacity: .8; max-width: 620px; }
                .db-hero-sub b { opacity: 1; }
                .db-hero-side { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
                .db-refresh {
                    display: inline-flex; align-items: center; gap: 8px;
                    background: ${accentOn}; color: ${accent}; border: none;
                    padding: 9px 18px; border-radius: 999px; font-weight: 600; font-size: 13px; cursor: pointer;
                }
                .db-refresh:disabled { opacity: .7; cursor: default; }
                .db-updated { font-size: 11px; opacity: .6; }
                .db-spin { animation: dbSpin 1s linear infinite; display: inline-block; }
                @keyframes dbSpin { to { transform: rotate(360deg); } }

                .db-warning {
                    border: 1px dashed ${theme.border}; background: ${theme.card}; color: ${theme.textLight};
                    border-radius: 12px; padding: 10px 16px; font-size: 13px; margin-bottom: 16px;
                }

                /* ---------- Stat cards ---------- */
                .db-stat {
                    width: 100%; height: 100%; text-align: left; font-family: inherit;
                    background: ${theme.card}; border: 1px solid ${theme.border}; border-radius: 16px;
                    padding: 16px 18px; color: ${theme.text}; cursor: pointer;
                    transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
                }
                .db-stat:hover { transform: translateY(-3px); box-shadow: 0 10px 24px rgba(0,0,0,0.08); border-color: ${theme.text}; }
                .db-stat-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
                .db-stat-icon {
                    width: 40px; height: 40px; border-radius: 12px; background: ${soft};
                    display: inline-flex; align-items: center; justify-content: center; font-size: 18px;
                }
                .db-stat-go { color: ${theme.textLight}; opacity: 0; transition: opacity .2s ease; }
                .db-stat:hover .db-stat-go { opacity: 1; }
                .db-stat-value { font-size: 28px; font-weight: 700; line-height: 1.1; }
                .db-stat-label { font-size: 13px; color: ${theme.textLight}; margin-top: 2px; }
                .db-stat-trend { font-size: 11px; color: ${theme.textLight}; margin-top: 10px; display: inline-flex; align-items: center; }
                .db-stat-trend.is-up {
                    color: ${theme.text}; font-weight: 600; background: ${soft};
                    padding: 2px 8px 2px 4px; border-radius: 999px;
                }
                .db-stat-trend i { font-size: 16px; }

                /* ---------- Section card ---------- */
                .db-card { overflow: hidden; display: flex; flex-direction: column; }
                .db-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; padding: 18px 20px 6px; }
                .db-card-title { margin: 0; font-size: 16px; font-weight: 700; color: ${theme.text}; }
                .db-card-sub { margin: 2px 0 0; font-size: 12px; color: ${theme.textLight}; }
                .db-card-body { padding: 12px 20px 20px; flex: 1; }
                .db-card-body.p-0 { padding: 8px 0 8px !important; }
                .db-link { background: none; border: none; color: ${theme.text}; font-size: 12px; font-weight: 600; cursor: pointer; text-decoration: underline; white-space: nowrap; }
                .db-chart { height: 280px; }

                /* ---------- Distribution ---------- */
                .db-dist { display: flex; flex-direction: column; gap: 12px; }
                .db-dist-row { background: none; border: none; padding: 0; text-align: left; font-family: inherit; color: ${theme.text}; cursor: pointer; }
                .db-dist-head { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 5px; }
                .db-dist-head span { color: ${theme.textLight}; }
                .db-dist-row:hover .db-dist-head span { color: ${theme.text}; }
                .db-dist-track { height: 8px; background: ${soft}; border-radius: 999px; overflow: hidden; }
                .db-dist-bar { height: 100%; background: ${accent}; border-radius: 999px; transition: width .6s ease; }

                /* ---------- Rows ---------- */
                .db-row {
                    display: flex; align-items: center; gap: 12px; width: 100%;
                    padding: 12px 20px; border-bottom: 1px solid ${theme.border};
                    background: none; text-align: left; font-family: inherit; color: ${theme.text};
                }
                .db-row:last-child { border-bottom: none; }
                .db-row-btn { border-left: none; border-right: none; border-top: none; cursor: pointer; transition: background .2s ease; }
                .db-row-btn:hover { background: ${soft}; }
                .db-row-btn:hover .db-row-arrow { transform: translateX(3px); }
                .db-row-icon {
                    width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
                    border: 1px solid ${theme.border}; display: inline-flex; align-items: center; justify-content: center;
                }
                .db-row-main { flex: 1; min-width: 0; }
                .db-row-title { font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
                .db-row-meta { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12px; color: ${theme.textLight}; }
                .db-row-arrow { color: ${theme.textLight}; transition: transform .2s ease; }
                .db-datebox {
                    width: 46px; flex-shrink: 0; text-align: center; border-radius: 10px; padding: 5px 0;
                    background: ${accent}; color: ${accentOn};
                }
                .db-datebox-day { display: block; font-size: 18px; font-weight: 700; line-height: 1; }
                .db-datebox-mon { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: .6px; margin-top: 2px; }
                .db-pill {
                    font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 999px; white-space: nowrap;
                    border: 1px solid ${theme.border}; color: ${theme.textLight}; max-width: 120px; overflow: hidden; text-overflow: ellipsis;
                }
                .db-pill.is-live { background: #dc2626; border-color: #dc2626; color: #fff; }

                .db-empty {
                    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
                    padding: 40px 16px; color: ${theme.textLight}; font-size: 13px;
                }
                .db-empty i { font-size: 30px; opacity: .4; }

                .db-skeleton {
                    border-radius: 8px;
                    background: linear-gradient(90deg, ${soft} 25%, ${theme.border} 37%, ${soft} 63%);
                    background-size: 400% 100%;
                    animation: dbShimmer 1.4s ease infinite;
                }
                @keyframes dbShimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

                @media (max-width: 575.98px) {
                    .db-hero { padding: 20px; border-radius: 16px; }
                    .db-hero-title { font-size: 21px; }
                    .db-hero-side { align-items: flex-start; }
                    .db-stat { padding: 14px; }
                    .db-stat-value { font-size: 22px; }
                    .db-stat-icon { width: 34px; height: 34px; font-size: 15px; }
                    .db-chart { height: 220px; }
                    .db-row { padding: 11px 14px; }
                    .db-card-head { padding: 16px 14px 4px; }
                    .db-card-body { padding: 10px 14px 16px; }
                }
                @media (prefers-reduced-motion: reduce) {
                    .db-skeleton, .db-spin { animation: none; }
                }
            `}</style>

            <div className="d-flex">
                <Sidebar theme={theme} isCollapsed={isCollapsed} activeView={activeView} setActiveView={setActiveView} styles={styles} />

                <div style={styles.mainArea} className="flex-grow-1">
                    <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} toggleSidebar={toggleSidebar} />

                    <div style={styles.contentScroll} className="db-scroll">
                        <div className="flex-grow-1">
                            {activeView !== 'dashboard' && (
                                <h4 className="mb-4 text-capitalize d-flex align-items-center fw-bold" style={{ color: theme.text }}>
                                    <span style={{ backgroundColor: accent, color: accentOn, padding: '8px', borderRadius: '8px', marginRight: '10px' }}>
                                        <i className="bi bi-grid-fill"></i>
                                    </span>
                                    {activeView.replace('-', ' ')}
                                </h4>
                            )}
                            {renderContent()}
                        </div>

                        <div className="mt-4">
                            <Footer theme={theme} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashbord;
