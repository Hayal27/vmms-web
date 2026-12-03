import { createContext, useContext, useReducer, useEffect } from 'react';
import Axios from 'axios';

const AuthContext = createContext();

// Secure token storage - prefer sessionStorage over localStorage for security
const getStoredValue = (key) => {
  return sessionStorage.getItem(key) || localStorage.getItem(key) || null;
};

const setStoredValue = (key, value) => {
  sessionStorage.setItem(key, value);
  localStorage.setItem(key, value); // Fallback for persistence
};

const removeStoredValue = (key) => {
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
};

const initialState = {
  user: getStoredValue('user_id'),
  name: getStoredValue('name'),
  lname: getStoredValue('lname'),
  role_id: getStoredValue('role_id'),
  tenant_id: getStoredValue('tenant_id'),
  user_name: getStoredValue('user_name'),
  isAuthenticated: !!getStoredValue('user_id'),
  lastActivity: Date.now(),
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN':
      setStoredValue('user_id', action.payload.user_id);
      setStoredValue('name', action.payload.name);
      setStoredValue('lname', action.payload.lname);
      setStoredValue('role_id', action.payload.role_id);
      setStoredValue('tenant_id', action.payload.tenant_id);
      setStoredValue('user_name', action.payload.user_name);
      return {
        ...state,
        user: action.payload.user_id,
        name: action.payload.name,
        lname: action.payload.lname,
        role_id: action.payload.role_id,
        tenant_id: action.payload.tenant_id,
        user_name: action.payload.user_name,
        isAuthenticated: true,
        lastActivity: Date.now(),
      };
    case 'LOGOUT':
      removeStoredValue('user_id');
      removeStoredValue('name');
      removeStoredValue('lname');
      removeStoredValue('role_id');
      removeStoredValue('tenant_id');
      removeStoredValue('user_name');
      removeStoredValue('vmms_auth_token');
      return {
        ...state,
        user: null,
        name: null,
        lname: null,
        role_id: null,
        tenant_id: null,
        user_name: null,
        isAuthenticated: false,
        lastActivity: null,
      };
    case 'UPDATE_ACTIVITY':
      return {
        ...state,
        lastActivity: Date.now(),
      };
    default:
      return state;
  }
};

const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const login = async (credentials) => {
    try {
      const response = await Axios.post("https://api.vmms.ethiopianitpark.et/login", credentials);
      if (response.data.success) {
        const { token, user } = response.data;
        setStoredValue("vmms_auth_token", token);
        dispatch({ type: 'LOGIN', payload: user });
        return { success: true };
      } else {
        console.error(response.data.message);
        return { success: false, message: response.data.message };
      }
    } catch (error) {
      console.error("Login failed:", error);
      return { success: false, message: "Login failed. Please try again." };
    }
  };

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  const updateActivity = () => {
    dispatch({ type: 'UPDATE_ACTIVITY' });
  };

  // Auto-logout after 30 minutes of inactivity and API session expiry
  useEffect(() => {
    const IDLE_TIME = 30 * 60 * 1000; // 30 minutes
    let idleTimer;

    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      updateActivity();
      idleTimer = setTimeout(() => {
        if (state.isAuthenticated) {
          console.log('Auto-logout due to inactivity');
          logout();
        }
      }, IDLE_TIME);
    };

    // Listen for custom auth:logout events (e.g. from HTTP 401 interceptor)
    const handleForcedLogout = () => {
      console.log('Forced logout triggered (e.g., session expired)');
      logout();
    };
    window.addEventListener('auth:logout', handleForcedLogout);

    if (state.isAuthenticated) {
      resetIdleTimer();

      // Listen for user activity
      const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
      events.forEach(event => {
        document.addEventListener(event, resetIdleTimer, true);
      });

      return () => {
        clearTimeout(idleTimer);
        window.removeEventListener('auth:logout', handleForcedLogout);
        events.forEach(event => {
          document.removeEventListener(event, resetIdleTimer, true);
        });
      };
    }

    return () => {
      window.removeEventListener('auth:logout', handleForcedLogout);
    };
  }, [state.isAuthenticated]);

  return (
    <AuthContext.Provider value={{ state, dispatch, login, logout, updateActivity }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export { AuthContext, AuthProvider, useAuth };
