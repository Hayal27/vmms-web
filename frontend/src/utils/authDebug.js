/**
 * Authentication Debug Utility
 * Helps diagnose authentication issues
 */

export const debugAuthState = () => {
  console.group('🔍 Authentication Debug Information');
  
  // Check all possible token storage keys
  const tokenKeys = [
    'vmms_auth_token',
    'vmms_token', 
    'token',
    'auth_token'
  ];
  
  const refreshTokenKeys = [
    'vmms_refresh_token',
    'refresh_token'
  ];
  
  const userKeys = [
    'vmms_user',
    'user',
    'currentUser'
  ];
  
  console.log('📋 Token Storage Check:');
  tokenKeys.forEach(key => {
    const value = localStorage.getItem(key);
    console.log(`  ${key}: ${value ? '✅ Present' : '❌ Missing'}`);
    if (value) {
      console.log(`    Value: ${value.substring(0, 20)}...`);
    }
  });
  
  console.log('🔄 Refresh Token Storage Check:');
  refreshTokenKeys.forEach(key => {
    const value = localStorage.getItem(key);
    console.log(`  ${key}: ${value ? '✅ Present' : '❌ Missing'}`);
  });
  
  console.log('👤 User Data Storage Check:');
  userKeys.forEach(key => {
    const value = localStorage.getItem(key);
    console.log(`  ${key}: ${value ? '✅ Present' : '❌ Missing'}`);
    if (value) {
      try {
        const userData = JSON.parse(value);
        console.log(`    User ID: ${userData.user_id || userData.id || 'N/A'}`);
        console.log(`    Username: ${userData.user_name || userData.username || 'N/A'}`);
        console.log(`    Role: ${userData.role_name || userData.role || 'N/A'}`);
      } catch (e) {
        console.log(`    Invalid JSON: ${value.substring(0, 50)}...`);
      }
    }
  });
  
  // Check session storage as well
  console.log('💾 Session Storage Check:');
  [...tokenKeys, ...refreshTokenKeys, ...userKeys].forEach(key => {
    const value = sessionStorage.getItem(key);
    if (value) {
      console.log(`  ${key}: ✅ Present in sessionStorage`);
    }
  });
  
  console.groupEnd();
  
  // Return summary
  const hasToken = tokenKeys.some(key => localStorage.getItem(key) || sessionStorage.getItem(key));
  const hasRefreshToken = refreshTokenKeys.some(key => localStorage.getItem(key) || sessionStorage.getItem(key));
  const hasUser = userKeys.some(key => localStorage.getItem(key) || sessionStorage.getItem(key));
  
  return {
    hasToken,
    hasRefreshToken,
    hasUser,
    isAuthenticated: hasToken && hasUser
  };
};

export const clearAllAuthData = () => {
  console.log('🧹 Clearing all authentication data...');
  
  const allKeys = [
    'vmms_auth_token', 'vmms_token', 'token', 'auth_token',
    'vmms_refresh_token', 'refresh_token',
    'vmms_user', 'user', 'currentUser'
  ];
  
  allKeys.forEach(key => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  
  console.log('✅ All authentication data cleared');
};

export const setTestAuthData = () => {
  console.log('🧪 Setting test authentication data...');
  
  // This is for testing purposes only - never use in production
  const testToken = 'test_token_' + Date.now();
  const testUser = {
    user_id: 1,
    user_name: 'test_user',
    fname: 'Test',
    lname: 'User',
    role_name: 'Admin',
    role_id: 1
  };
  
  localStorage.setItem('vmms_auth_token', testToken);
  localStorage.setItem('vmms_user', JSON.stringify(testUser));
  
  console.log('✅ Test authentication data set');
  return { token: testToken, user: testUser };
};
