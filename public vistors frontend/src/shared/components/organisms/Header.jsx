import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import logo from "../../../assets/images/android-chrome-512x512-1.jpg";
import { useAuth } from "../../../domains/auth/services/AuthContext";
import { useTheme } from "../../services/ThemeService";
import { Config } from "../../../infrastructure/index.js";

const BACKEND_URL = Config.api.baseUrl;

const Header = () => {
  const { state, dispatch } = useAuth();
  const { currentTheme, themes, changeTheme, getThemeClasses } = useTheme();
  const token = localStorage.getItem("token");
  const [profilePic, setProfilePic] = useState("");
  const [role, setRole] = useState("");
  const [unreadPlans, setUnreadPlans] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [fetchMessage, setFetchMessage] = useState("");
  const [fetchError, setFetchError] = useState("");
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    // Only fetch if we don't have role and have token and user
    if (!role && token && state.user) {
      axios
        .get(`${BACKEND_URL}/userrole/${state.user}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
          if (res.data && res.data.role_name) {
            setRole(res.data.role_name);
          }
        })
        .catch((err) =>
          console.error("Error fetching role:", err.response ? err.response.data : err.message)
        );
    }
  }, [token, state.user, role]);

  useEffect(() => {
    const userId =
      typeof state.user === "object" && state.user.user_id ? state.user.user_id : state.user;
    // Only fetch if we don't have profile pic and have token and user
    if (userId && token && !profilePic) {
      axios
        .get(`${BACKEND_URL}/profile/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
          if (res.data && res.data.success) {
            let avatarUrl = res.data.avatarUrl;
            avatarUrl = avatarUrl.replace(/\\/g, '/');
            if (avatarUrl.includes("/uploads/")) {
              avatarUrl = avatarUrl.replace("/uploads/", "/uploads/");
            }
            setProfilePic(avatarUrl);
            setFetchError("");
            setImageLoadFailed(false);
          } else {
            setFetchError("No profile picture found.");
            setFetchMessage("");
          }
        })
        .catch((err) => {
          const errorMsg = err.response ? err.response.data : err.message;
          console.error("Error fetching profile picture:", errorMsg);
          setFetchMessage("");
        });
    }
  }, [token, state.user, profilePic]); // Add profilePic to prevent unnecessary calls

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    dispatch({ type: "LOGOUT" });
    try {
      await fetch(`${BACKEND_URL}/logout/${state.user}`, {
        method: "PUT",
        headers: {
          "Content-type": "application/json",
          Authorization: `Bearer ${token}`
        }
      });
    } catch (error) {
      console.error(error);
    }
  };

  const markAllAsRead = async () => {
    const planIds = unreadPlans.map((plan) => plan.plan_id);
    try {
      await axios.put(
        `${BACKEND_URL}/api/plan/update-read`,
        { plan_ids: planIds, read_status: "1" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUnreadPlans([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (e, plan_id) => {
    e.preventDefault();
    try {
      await axios.put(
        `${BACKEND_URL}/api/plan/${plan_id}/update-read`,
        { uid: state.user, value: "1" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error("Error updating read status:", err);
    }
  };

  const handleImageLoad = () => {
    console.log("Profile picture rendered successfully in UI:", profilePic);
    setFetchError("");
    setImageLoadFailed(false);
  };

  const handleImageError = (e) => {
    const errorURL = e.target.src;
    console.error("Error rendering profile picture in UI for URL:", errorURL);
    setFetchMessage("");
    setImageLoadFailed(true);
  };

  const toggleCompact = () => {
    setIsCompact(!isCompact);
    // Store preference in localStorage
    localStorage.setItem('headerCompact', !isCompact);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.error('Error attempting to enable fullscreen:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((err) => {
        console.error('Error attempting to exit fullscreen:', err);
      });
    }
  };

  // Load compact preference on mount
  useEffect(() => {
    const savedCompact = localStorage.getItem('headerCompact');
    if (savedCompact === 'true') {
      setIsCompact(true);
    }
  }, []);

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  return (
    <>
      {/* Professional Responsive Header */}
      <header className={`fixed top-0 left-0 right-0 ${isCompact ? 'h-10 sm:h-12' : 'h-14 sm:h-16 lg:h-20'} bg-[#0B0F19] border-b border-slate-800/80 shadow-lg shadow-black/20 z-50 transition-all duration-300`}>
        <div className="flex items-center justify-between h-full px-3 sm:px-4 lg:px-8 max-w-full">
          
          {/* Left Section - Brand Only */}
          <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0 min-w-0">
            {/* Enhanced Brand Section */}
            <Link 
              to="/" 
              className="group flex items-center space-x-2 sm:space-x-3 text-white no-underline transition-all duration-300 min-w-0"
            >
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-indigo-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <img 
                  src={logo} 
                  alt="ETHITPC Logo" 
                  className={`relative ${isCompact ? 'w-6 h-6 sm:w-8 sm:h-8' : 'w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12'} rounded-xl ring-1 ring-slate-700 shadow-sm transition-all duration-300`} 
                />
              </div>
              <div className={`hidden xs:block min-w-0 ${isCompact ? 'hidden sm:block' : ''}`}>
                <div className="flex items-center space-x-2">
                  <h1 className={`${isCompact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base lg:text-lg'} font-bold text-white leading-tight truncate transition-all duration-300`}>
                    Ethiopian IT Park
                  </h1>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600/20 text-blue-400 border border-blue-500/30 tracking-wider">
                    EITPC
                  </span>
                </div>
                <p className={`${isCompact ? 'text-[10px] hidden' : 'text-[11px]'} text-slate-400 font-medium -mt-0.5 hidden sm:block truncate transition-all duration-300`}>
                  Visitor &amp; Material Management System
                </p>
              </div>
            </Link>
          </div>

          {/* Center Section - Enhanced Search */}
          <div className={`${isCompact ? 'hidden' : 'hidden lg:flex'} items-center space-x-4 xl:space-x-6 flex-1 justify-center max-w-3xl`}>
            <div className="relative flex-1 max-w-lg">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <i className="bi bi-search text-slate-500 text-sm"></i>
              </div>
              <input
                type="text"
                placeholder="Search plans, reports, users..."
                className="w-full h-11 pl-11 pr-12 bg-[#131926] border border-slate-800 rounded-xl text-slate-200 text-sm placeholder-slate-500 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 hover:border-slate-700"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                <kbd className="px-2 py-1 text-xs text-slate-400 bg-slate-800/80 rounded border border-slate-700">
                  ⌘K
                </kbd>
              </div>
            </div>

            {/* Enhanced Time Display */}
            <div className="flex items-center space-x-2 px-3 py-1.5 bg-[#131926] rounded-xl border border-slate-800 text-xs">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-slate-300 font-semibold tabular-nums">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 tracking-wider">
                LIVE EAT
              </span>
            </div>
          </div>

          {/* Right Section - Enhanced Actions */}
          <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">

            {/* Mobile Search Button */}
            <button className="lg:hidden p-2 sm:p-2.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl transition-all duration-300 active:scale-95 focus:outline-none">
              <i className="bi bi-search text-base sm:text-lg"></i>
            </button>

            {/* Quick Actions - Enhanced for different screen sizes */}
            <div className="hidden md:flex items-center space-x-1">
              {/* Theme Switcher */}
              <div className="relative">
                <button 
                  className="p-2 lg:p-2.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl transition-all duration-300 focus:outline-none"
                  onClick={() => setShowThemeSelector(!showThemeSelector)}
                  title="Change Theme"
                >
                  <i className={`${themes[currentTheme]?.icon || 'bi-palette'} text-lg`}></i>
                </button>

                {showThemeSelector && (
                  <div className="absolute top-full right-0 mt-2 w-64 bg-[#131926] rounded-2xl shadow-2xl border border-slate-800 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-300">
                    <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">Choose Theme</h3>
                        <button 
                          onClick={() => setShowThemeSelector(false)}
                          className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors duration-200"
                        >
                          <i className="bi bi-x text-lg"></i>
                        </button>
                      </div>
                    </div>
                    <div className="p-2">
                      {Object.values(themes).map((theme) => (
                        <button
                          key={theme.name}
                          onClick={() => {
                            changeTheme(theme.name);
                            setShowThemeSelector(false);
                          }}
                          className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                            currentTheme === theme.name 
                              ? 'bg-blue-600 text-white' 
                              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            currentTheme === theme.name ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'
                          }`}>
                            <i className={`${theme.icon} text-sm`}></i>
                          </div>
                          <span className="font-medium">{theme.displayName}</span>
                          {currentTheme === theme.name && (
                            <div className="ml-auto">
                              <i className="bi bi-check-circle-fill text-white text-sm"></i>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Toggle */}
              <button 
                className={`p-2 lg:p-2.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl transition-all duration-300 focus:outline-none ${isCompact ? 'bg-blue-600/20 text-blue-400' : ''}`}
                onClick={toggleCompact}
                title={isCompact ? "Exit Compact Mode" : "Compact Mode"}
              >
                <i className={`${isCompact ? 'bi bi-arrows-expand' : 'bi bi-arrows-collapse'} text-lg`}></i>
              </button>
              
              {/* Fullscreen Toggle */}
              <button 
                className={`p-2 lg:p-2.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl transition-all duration-300 focus:outline-none ${isFullscreen ? 'bg-emerald-600/20 text-emerald-400' : ''}`}
                onClick={toggleFullscreen}
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                <i className={`${isFullscreen ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen'} text-lg`}></i>
              </button>
            </div>

            {/* Enhanced Notifications */}
            <div className="relative">
              <button
                className="relative p-2 lg:p-2.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl transition-all duration-200 focus:outline-none"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
              >
                <i className="bi bi-bell text-base sm:text-lg lg:text-xl"></i>
                {unreadPlans.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadPlans.length > 9 ? '9+' : unreadPlans.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-[#131926] rounded-2xl shadow-2xl border border-slate-800 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-300">
                  {/* Enhanced Header */}
                  <div className="px-4 sm:px-6 py-4 bg-[#0B0F19] border-b border-slate-800">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base sm:text-lg font-semibold text-white">Notifications</h3>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 bg-blue-600/20 text-blue-400 text-xs font-semibold rounded-full border border-blue-500/30">
                          {unreadPlans.length} new
                        </span>
                        <button 
                          onClick={() => setShowNotifications(false)}
                          className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors duration-200"
                        >
                          <i className="bi bi-x text-lg"></i>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Enhanced Content */}
                  <div className="max-h-80 overflow-y-auto scrollbar-thin">
                    {unreadPlans.length > 0 ? (
                      unreadPlans.map((plan, index) => (
                        <div key={plan.plan_id} className="px-4 sm:px-6 py-4 border-b border-slate-800/60 hover:bg-slate-800/40 transition-colors duration-200 cursor-pointer">
                          <div className="flex items-start space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                              <i className="bi bi-exclamation-triangle text-white text-sm"></i>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-semibold text-white truncate">
                                {plan.plan_subject}
                              </h4>
                              <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                                {plan.plan_description}
                              </p>
                              <p className="text-xs text-slate-500 mt-2">
                                {new Date(plan.created_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 sm:px-6 py-12 text-center">
                        <div className="w-14 h-14 bg-slate-800/60 rounded-2xl flex items-center justify-center mx-auto mb-3">
                          <i className="bi bi-bell-slash text-slate-500 text-2xl"></i>
                        </div>
                        <p className="text-slate-400 text-sm">No new notifications</p>
                      </div>
                    )}
                  </div>

                  {/* Enhanced Footer */}
                  {unreadPlans.length > 0 && (
                    <div className="px-4 sm:px-6 py-3 bg-[#0B0F19] border-t border-slate-800">
                      <button
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-all duration-200"
                        onClick={markAllAsRead}
                      >
                        Mark all as read
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Enhanced Profile Dropdown */}
            <div className="relative">
              <button
                className="flex items-center space-x-2 sm:space-x-3 p-1.5 lg:p-2 hover:bg-slate-800/60 rounded-xl transition-all duration-200 group focus:outline-none"
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              >
                <div className="relative flex-shrink-0">
                  <div className={`${isCompact ? 'w-6 h-6 sm:w-8 sm:h-8' : 'w-8 h-8 lg:w-9 lg:h-9'} rounded-xl overflow-hidden ring-1 ring-slate-700 group-hover:ring-slate-600 transition-all duration-200`}>
                    {!imageLoadFailed && profilePic ? (
                      <img
                        src={profilePic}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onLoad={handleImageLoad}
                        onError={handleImageError}
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white">
                        {state.name ? `${state.name.charAt(0)}${state.lname ? state.lname.charAt(0) : ''}`.toUpperCase() : 'AT'}
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-[#0B0F19] rounded-full"></div>
                </div>

                <div className={`${isCompact ? 'hidden' : 'hidden sm:block'} text-left min-w-0`}>
                  <p className="text-xs sm:text-sm font-semibold text-white leading-tight truncate">
                    {state.name ? `${state.name} ${state.lname || ''}`.trim() : "Dr. Alemayehu Tadesse"}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                    {role || "Director General"}
                  </p>
                </div>

                <i className={`bi bi-chevron-down text-slate-500 text-xs group-hover:text-slate-300 transition-colors duration-200 ${isCompact ? 'hidden' : 'hidden sm:block'}`}></i>
              </button>

              {showProfileDropdown && (
                <div className="absolute top-full right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200/60 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-300">
                  {/* Enhanced Profile Header */}
                  <div className="px-4 sm:px-6 py-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-slate-200/60">
                    <div className="flex items-center space-x-4">
                      <div className="relative flex-shrink-0">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden ring-3 ring-white shadow-lg">
                          {!imageLoadFailed && profilePic ? (
                            <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                              <i className="bi bi-person text-slate-600 text-xl"></i>
                            </div>
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-3 border-white rounded-full"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-bold text-slate-800 truncate">
                          {`${state.name || ""} ${state.lname || ""}`}
                        </h3>
                        <p className="text-sm text-slate-600 truncate">
                          {state.user_name || ""}
                        </p>
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full mt-1">
                          {role}
                        </span>
                      </div>
                      <button 
                        onClick={() => setShowProfileDropdown(false)}
                        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors duration-200"
                      >
                        <i className="bi bi-x text-lg"></i>
                      </button>
                    </div>
                  </div>

                  {/* Enhanced Menu Items */}
                  <div className="py-2">
                    <Link 
                      to="/ProfilePictureUpload" 
                      className="flex items-center space-x-3 px-4 sm:px-6 py-3 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-all duration-200 no-underline group"
                      onClick={() => setShowProfileDropdown(false)}
                    >
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors duration-200">
                        <i className="bi bi-image text-blue-600 text-sm"></i>
                      </div>
                      <span className="font-medium">Change Profile Picture</span>
                    </Link>
                    
                    <Link 
                      to="/change-password" 
                      className="flex items-center space-x-3 px-4 sm:px-6 py-3 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-all duration-200 no-underline group"
                      onClick={() => setShowProfileDropdown(false)}
                    >
                      <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center group-hover:bg-amber-200 transition-colors duration-200">
                        <i className="bi bi-lock text-amber-600 text-sm"></i>
                      </div>
                      <span className="font-medium">Change Password</span>
                    </Link>

                    <div className="my-2 mx-4 sm:mx-6 h-px bg-slate-200"></div>

                    <button 
                      onClick={handleLogout} 
                      className="flex items-center space-x-3 w-full px-4 sm:px-6 py-3 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    >
                      <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center group-hover:bg-red-200 transition-colors duration-200">
                        <i className="bi bi-box-arrow-right text-red-600 text-sm"></i>
                      </div>
                      <span className="font-medium">Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Toast Messages */}
      {(fetchMessage || fetchError) && (
        <div className="fixed top-24 right-4 z-50 space-y-2">
          {fetchMessage && (
            <div className="flex items-center space-x-3 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl shadow-lg animate-in slide-in-from-right-2 duration-300">
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="bi bi-check text-white text-xs"></i>
              </div>
              <span className="text-sm font-medium">{fetchMessage}</span>
              <button
                onClick={() => setFetchMessage("")}
                className="text-green-600 hover:text-green-800 transition-colors duration-200"
              >
                <i className="bi bi-x-lg text-sm"></i>
              </button>
            </div>
          )}
          
          {fetchError && (
            <div className="flex items-center space-x-3 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl shadow-lg animate-in slide-in-from-right-2 duration-300">
              <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="bi bi-exclamation text-white text-xs"></i>
              </div>
              <span className="text-sm font-medium">{fetchError}</span>
              <button
                onClick={() => setFetchError("")}
                className="text-red-600 hover:text-red-800 transition-colors duration-200"
              >
                <i className="bi bi-x-lg text-sm"></i>
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default Header;