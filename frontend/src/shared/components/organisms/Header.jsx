import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HttpClient } from "../../../infrastructure/api";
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
      HttpClient
        .get(`/userrole/${state.user}`)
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
      HttpClient
        .get(`/profile/${userId}`)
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
      await HttpClient.put(
        '/plan/update-read',
        { plan_ids: planIds, read_status: "1" }
      );
      setUnreadPlans([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (e, plan_id) => {
    e.preventDefault();
    try {
      await HttpClient.put(
        `/plan/${plan_id}/update-read`,
        { uid: state.user, value: "1" }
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

  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [passwordStatus, setPasswordStatus] = useState({
    loading: false,
    message: "",
    type: "" // success, error
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordStatus({ loading: false, message: "Passwords do not match", type: "error" });
      return;
    }

    setPasswordStatus({ loading: true, message: "", type: "" });
    console.log('📤 Sending Change Password Request:', {
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword
    });

    try {
      const response = await HttpClient.post('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      if (response.data.success) {
        setPasswordStatus({ loading: false, message: "Password changed successfully", type: "success" });
        setTimeout(() => {
          setShowChangePassword(false);
          setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
          setPasswordStatus({ loading: false, message: "", type: "" });
        }, 2000);
      } else {
        setPasswordStatus({ loading: false, message: response.data.message || "Failed to change password", type: "error" });
      }
    } catch (error) {
      setPasswordStatus({
        loading: false,
        message: error.data?.message || error.message || "An error occurred",
        type: "error"
      });
    }
  };

  return (
    <>
      {/* Professional Responsive Header */}
      <header className={`fixed top-0 left-0 right-0 ${isCompact ? 'h-10 sm:h-12' : 'h-14 sm:h-16 lg:h-20'} ${getThemeClasses('bg', 'backdrop')} backdrop-blur-xl ${getThemeClasses('border', 'primary')}/60 shadow-lg shadow-slate-900/5 z-50 transition-all duration-300`}>
        <div className="flex items-center justify-between h-full px-3 sm:px-4 lg:px-8 max-w-full">

          {/* Left Section - Brand Only */}
          <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0 min-w-0">
            {/* Enhanced Brand Section */}
            <Link
              to="/"
              className={`group flex items-center space-x-2 sm:space-x-3 ${getThemeClasses('text', 'primary')} hover:${getThemeClasses('text', 'secondary')} no-underline transition-all duration-300 min-w-0`}
            >
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-indigo-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <img
                  src={logo}
                  alt="ETHITPC Logo"
                  className={`relative ${isCompact ? 'w-6 h-6 sm:w-8 sm:h-8' : 'w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12'} rounded-xl ring-2 ring-white/50 shadow-sm transition-all duration-300`}
                />
              </div>
              <div className={`hidden xs:block min-w-0 ${isCompact ? 'hidden sm:block' : ''}`}>
                <h1 className={`${isCompact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base lg:text-xl'} font-bold bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 bg-clip-text text-transparent leading-tight truncate transition-all duration-300`}>
                  ETHITPC
                </h1>
                <p className={`${isCompact ? 'text-xs hidden' : 'text-xs lg:text-sm'} text-slate-500 font-medium -mt-0.5 hidden sm:block truncate transition-all duration-300`}>
                  {role || "Loading..."}
                </p>
              </div>
            </Link>
          </div>

          {/* Center Section - Enhanced Search */}
          <div className={`${isCompact ? 'hidden' : 'hidden lg:flex'} items-center space-x-4 xl:space-x-6 flex-1 justify-center max-w-3xl`}>
            <div className="relative flex-1 max-w-lg">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <i className="bi bi-search text-slate-400 text-sm"></i>
              </div>
              <input
                type="text"
                placeholder="Search plans, reports, users..."
                className="w-full h-11 pl-11 pr-12 bg-slate-50/80 border border-slate-200/60 rounded-xl text-slate-700 text-sm placeholder-slate-400 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white hover:bg-white/90"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                <kbd className="px-2 py-1 text-xs text-slate-400 bg-slate-100 rounded border border-slate-200">
                  ⌘K
                </kbd>
              </div>
            </div>

            {/* Enhanced Time Display */}
            <div className="flex items-center space-x-2 px-3 py-2 bg-gradient-to-r from-slate-50/80 to-slate-100/80 rounded-xl border border-slate-200/40">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <i className="bi bi-clock text-slate-600 text-sm"></i>
              <span className="text-slate-700 text-sm font-medium tabular-nums">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {/* Right Section - Enhanced Actions */}
          <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">

            {/* Mobile Search Button */}
            <button className="lg:hidden p-2 sm:p-2.5 text-slate-600 hover:text-slate-800 hover:bg-slate-100/80 rounded-xl transition-all duration-300 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/20">
              <i className="bi bi-search text-base sm:text-lg"></i>
            </button>

            {/* Quick Actions - Enhanced for different screen sizes */}
            <div className="hidden md:flex items-center space-x-1">
              {/* Theme Switcher */}
              <div className="relative">
                {/* <button 
                  className={`p-2 lg:p-2.5 ${getThemeClasses('text', 'tertiary')} hover:${getThemeClasses('text', 'primary')} ${getThemeClasses('interactive', 'hover')} rounded-xl transition-all duration-300 ${getThemeClasses('interactive', 'focus')} focus:outline-none focus:ring-2`}
                  onClick={() => setShowThemeSelector(!showThemeSelector)}
                  title="Change Theme"
                >
                  <i className={`${themes[currentTheme]?.icon || 'bi-palette'} text-lg`}></i>
                </button> */}

                {showThemeSelector && (
                  <div className={`absolute top-full right-0 mt-2 w-64 ${getThemeClasses('bg', 'card')} rounded-2xl shadow-2xl ${getThemeClasses('border', 'primary')} overflow-hidden z-50 animate-in slide-in-from-top-2 duration-300`}>
                    <div className={`px-4 py-3 ${getThemeClasses('bg', 'secondary')} ${getThemeClasses('border', 'primary')} border-b`}>
                      <div className="flex items-center justify-between">
                        <h3 className={`text-sm font-semibold ${getThemeClasses('text', 'primary')}`}>Choose Theme</h3>
                        <button
                          onClick={() => setShowThemeSelector(false)}
                          className={`p-1 ${getThemeClasses('text', 'muted')} hover:${getThemeClasses('text', 'primary')} rounded-lg transition-colors duration-200`}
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
                          className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${currentTheme === theme.name
                            ? `${getThemeClasses('bg', 'tertiary')} ${getThemeClasses('text', 'primary')}`
                            : `${getThemeClasses('text', 'secondary')} ${getThemeClasses('interactive', 'hover')}`
                            }`}
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${currentTheme === theme.name ? 'bg-blue-500 text-white' : `${getThemeClasses('bg', 'secondary')}`
                            }`}>
                            <i className={`${theme.icon} text-sm`}></i>
                          </div>
                          <span className="font-medium">{theme.displayName}</span>
                          {currentTheme === theme.name && (
                            <div className="ml-auto">
                              <i className="bi bi-check-circle-fill text-blue-500 text-sm"></i>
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
                className={`p-2 lg:p-2.5 ${getThemeClasses('text', 'tertiary')} hover:${getThemeClasses('text', 'primary')} ${getThemeClasses('interactive', 'hover')} rounded-xl transition-all duration-300 ${getThemeClasses('interactive', 'focus')} focus:outline-none focus:ring-2 ${isCompact ? 'bg-blue-100 text-blue-600' : ''}`}
                onClick={toggleCompact}
                title={isCompact ? "Exit Compact Mode" : "Compact Mode"}
              >
                <i className={`${isCompact ? 'bi bi-arrows-expand' : 'bi bi-arrows-collapse'} text-lg`}></i>
              </button>

              {/* Fullscreen Toggle */}
              <button
                className={`p-2 lg:p-2.5 ${getThemeClasses('text', 'tertiary')} hover:${getThemeClasses('text', 'primary')} ${getThemeClasses('interactive', 'hover')} rounded-xl transition-all duration-300 ${getThemeClasses('interactive', 'focus')} focus:outline-none focus:ring-2 ${isFullscreen ? 'bg-green-100 text-green-600' : ''}`}
                onClick={toggleFullscreen}
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                <i className={`${isFullscreen ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen'} text-lg`}></i>
              </button>
            </div>

            {/* Enhanced Notifications */}
            <div className="relative">
              <button
                className="relative p-2 lg:p-2.5 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
              >
                <i className="bi bi-bell text-base sm:text-lg lg:text-xl"></i>
                {unreadPlans.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-bounce">
                    {unreadPlans.length > 9 ? '9+' : unreadPlans.length}
                  </span>
                )}
                <div className="absolute inset-0 bg-blue-500/10 rounded-xl scale-0 group-hover:scale-100 transition-transform duration-200"></div>
              </button>

              {showNotifications && (
                <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/60 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-300">
                  {/* Enhanced Header */}
                  <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200/60">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base sm:text-lg font-semibold text-slate-800">Notifications</h3>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                          {unreadPlans.length} new
                        </span>
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors duration-200"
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
                        <div key={plan.plan_id} className="px-4 sm:px-6 py-4 border-b border-slate-100 hover:bg-slate-50 transition-colors duration-200 cursor-pointer">
                          <div className="flex items-start space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                              <i className="bi bi-exclamation-triangle text-white text-sm"></i>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-semibold text-slate-800 truncate">
                                {plan.plan_subject}
                              </h4>
                              <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                                {plan.plan_description}
                              </p>
                              <p className="text-xs text-slate-400 mt-2">
                                {new Date(plan.created_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 sm:px-6 py-12 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                          <i className="bi bi-bell-slash text-slate-400 text-2xl"></i>
                        </div>
                        <p className="text-slate-500 text-sm">No new notifications</p>
                      </div>
                    )}
                  </div>

                  {/* Enhanced Footer */}
                  {unreadPlans.length > 0 && (
                    <div className="px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-200/60">
                      <button
                        className="w-full py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-medium rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                className="flex items-center space-x-2 sm:space-x-3 p-1.5 lg:p-2 hover:bg-slate-100 rounded-xl transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              >
                <div className="relative flex-shrink-0">
                  <div className={`${isCompact ? 'w-6 h-6 sm:w-8 sm:h-8' : 'w-8 h-8 lg:w-10 lg:h-10'} rounded-xl overflow-hidden ring-2 ring-slate-200 group-hover:ring-slate-300 transition-all duration-200`}>
                    {!imageLoadFailed && profilePic ? (
                      <img
                        src={profilePic}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onLoad={handleImageLoad}
                        onError={handleImageError}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                        <i className="bi bi-person text-slate-600 text-base lg:text-lg"></i>
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                </div>

                <div className={`${isCompact ? 'hidden' : 'hidden sm:block'} text-left min-w-0`}>
                  <p className="text-sm font-semibold text-slate-800 leading-tight truncate">
                    {state.name || "User"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {role}
                  </p>
                </div>

                <i className={`bi bi-chevron-down text-slate-400 text-xs group-hover:text-slate-600 transition-colors duration-200 ${isCompact ? 'hidden' : 'hidden sm:block'}`}></i>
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
                      // to="/ProfilePictureUpload" 
                      className="flex items-center space-x-3 px-4 sm:px-6 py-3 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-all duration-200 no-underline group"
                      onClick={() => setShowProfileDropdown(false)}
                    >
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors duration-200">
                        <i className="bi bi-image text-blue-600 text-sm"></i>
                      </div>
                      <span className="font-medium">Change Profile Picture</span>
                    </Link>

                    <button
                      onClick={() => {
                        setShowChangePassword(true);
                        setShowProfileDropdown(false);
                      }}
                      className="flex items-center space-x-3 w-full px-4 sm:px-6 py-3 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-all duration-200 group focus:outline-none"
                    >
                      <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center group-hover:bg-amber-200 transition-colors duration-200">
                        <i className="bi bi-lock text-amber-600 text-sm"></i>
                      </div>
                      <span className="font-medium">Change Password</span>
                    </button>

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

      {/* Change Password Modal */}
      {showChangePassword && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">Change Password</h2>
                <button
                  onClick={() => setShowChangePassword(false)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              {passwordStatus.message && (
                <div className={`p-4 rounded-xl mb-6 text-sm flex items-center space-x-2 ${passwordStatus.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                  }`}>
                  <i className={`bi ${passwordStatus.type === 'success' ? 'bi-check-circle' : 'bi-exclamation-circle'}`}></i>
                  <span>{passwordStatus.message}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Current Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.current ? "text" : "password"}
                      required
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all pr-12"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('current')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <i className={`bi ${showPasswords.current ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">New Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.new ? "text" : "password"}
                      required
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all pr-12"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('new')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <i className={`bi ${showPasswords.new ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.confirm ? "text" : "password"}
                      required
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all pr-12"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('confirm')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <i className={`bi ${showPasswords.confirm ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={passwordStatus.loading}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 shadow-lg"
                >
                  {passwordStatus.loading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Updating...</span>
                    </div>
                  ) : 'Update Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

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