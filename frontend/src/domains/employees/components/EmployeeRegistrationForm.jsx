import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../../../shared/services/ThemeService";
import httpClient from "../../../infrastructure/api/HttpClient";

const EmployeeRegistration = ({ sidebarState: propSidebarState }) => {
  const { getThemeClasses } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  // Detect edit mode: employee passed via router state
  const editEmployee = location.state?.employee || null;
  const isEditMode = !!editEmployee;

  // State for roles, departments, supervisors, success message, error message, and form data
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Sidebar state management
  const [sidebarState, setSidebarState] = useState({
    isCollapsed: false,
    sidebarWidth: 80,
    mainContentMargin: 280
  });

  const [data, setData] = useState({
    name: editEmployee?.name || "",
    role_id: editEmployee?.role_id || "",
    department_id: editEmployee?.department_id || "",
    supervisor_id: editEmployee?.supervisor_id || "",
    fname: editEmployee?.fname || "",
    lname: editEmployee?.lname || "",
    email: editEmployee?.email || "",
    phone: editEmployee?.phone || "",
    sex: editEmployee?.sex || "",
  });

  // Listen for sidebar state changes
  useEffect(() => {
    if (propSidebarState) {
      setSidebarState(propSidebarState);
    }
  }, [propSidebarState]);

  useEffect(() => {
    const handleSidebarChange = (event) => {
      setSidebarState({
        isCollapsed: event.detail.isCollapsed,
        sidebarWidth: event.detail.sidebarWidth,
        mainContentMargin: event.detail.mainContentMargin
      });
    };

    window.addEventListener('sidebarStateChange', handleSidebarChange);
    return () => {
      window.removeEventListener('sidebarStateChange', handleSidebarChange);
    };
  }, []);

  // Fetch roles, departments, and supervisors on component mount
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const response = await httpClient.get("/roles");
        const list = Array.isArray(response.data) ? response.data : (response.data.roles || response.data.data || []);
        setRoles(list);
      } catch (error) {
        console.error("Error fetching roles:", error);
      }
    };

    const fetchDepartments = async () => {
      try {
        const response = await httpClient.get("/departments");
        const list = Array.isArray(response.data) ? response.data : (response.data.departments || response.data.data || []);
        setDepartments(list);
      } catch (error) {
        console.error("Error fetching departments:", error);
      }
    };

    const fetchSupervisors = async () => {
      try {
        const response = await httpClient.get("/supervisors");
        const list = Array.isArray(response.data) ? response.data : (response.data.supervisors || response.data.data || []);
        setSupervisors(list);
      } catch (error) {
        console.error("Error fetching supervisors:", error);
      }
    };

    fetchRoles();
    fetchDepartments();
    fetchSupervisors();
  }, []);

  // Form validation function
  const validateForm = () => {
    const errors = {};

    // Required field validations
    if (!data.fname.trim()) errors.fname = "First name is required";
    if (!data.lname.trim()) errors.lname = "Last name is required";
    if (!data.email.trim()) errors.email = "Email is required";
    if (!data.phone.trim()) errors.phone = "Phone number is required";
    if (!data.sex) errors.sex = "Gender is required";
    if (!data.role_id) errors.role_id = "Role is required";

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (data.email && !emailRegex.test(data.email)) {
      errors.email = "Please enter a valid email address";
    }

    // Phone validation (basic)
    const phoneRegex = /^[0-9+\-\s()]+$/;
    if (data.phone && !phoneRegex.test(data.phone)) {
      errors.phone = "Please enter a valid phone number";
    }

    // Name validation (no numbers)
    const nameRegex = /^[a-zA-Z\s]+$/;
    if (data.fname && !nameRegex.test(data.fname)) {
      errors.fname = "First name should only contain letters";
    }
    if (data.lname && !nameRegex.test(data.lname)) {
      errors.lname = "Last name should only contain letters";
    }

    return errors;
  };

  // Handle form data change with real-time validation
  const handleChange = (e) => {
    const { name, value } = e.target;
    setData({ ...data, [name]: value });

    // Auto-generate name field
    if (name === 'fname' || name === 'lname') {
      setData(prev => ({
        ...prev,
        [name]: value,
        name: name === 'fname' ? `${value} ${prev.lname}`.trim() : `${prev.fname} ${value}`.trim()
      }));
    }

    // Clear specific field error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  // Enhanced submit function with validation — handles both ADD and EDIT
  const submit = async (e) => {
    e.preventDefault();

    // Validate form
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setErrorMessage("Please fix the errors below");
      setSuccessMessage("");
      return;
    }

    setLoading(true);
    setFormErrors({});

    try {
      let response;
      if (isEditMode) {
        // UPDATE existing employee
        response = await httpClient.put(
          `/employees/${editEmployee.employee_id}`,
          data
        );
        setSuccessMessage("Employee updated successfully!");
      } else {
        // ADD new employee
        response = await httpClient.post("/addEmployee", data);
        setSuccessMessage("Employee successfully registered! User account created with default credentials.");
      }

      console.log(response.data);
      setErrorMessage("");

      if (!isEditMode) {
        // Reset form only for new registrations
        setData({
          name: "",
          role_id: "",
          department_id: "",
          supervisor_id: "",
          fname: "",
          lname: "",
          email: "",
          phone: "",
          sex: "",
        });
      }

      // Navigate back to the employee list after a short delay
      setTimeout(() => {
        navigate('/EmployeeTable');
      }, 1500);

    } catch (error) {
      console.error("Registration/Update error:", error);
      setErrorMessage(
        isEditMode
          ? "An error occurred while updating. Please try again."
          : "An error occurred during registration. Please try again."
      );
      setSuccessMessage("");
    } finally {
      setLoading(false);
    }
  };

  // Dynamic styles based on sidebar state
  const dynamicStyles = propSidebarState ? {} : {
    marginLeft: sidebarState.isCollapsed ? '0' : `${sidebarState.sidebarWidth || 280}px`,
    transition: 'margin-left 0.3s ease-in-out',
    minHeight: '100vh'
  };

  // Mobile responsive - no margin on mobile
  if (typeof window !== 'undefined' && window.innerWidth <= 768) {
    dynamicStyles.marginLeft = '0';
  }

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 transition-all duration-300 ease-in-out"
      style={dynamicStyles}
      data-sidebar-collapsed={sidebarState.isCollapsed}
    >
      <div className="px-4 py-6 max-w-full">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 mb-8 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-200 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-3">
                  <div className="p-3 bg-gradient-to-br from-[#075985] to-[#0c4a6e] rounded-xl shadow-lg">
                    <i className={`bi ${isEditMode ? 'bi-pencil-square' : 'bi-person-plus'} text-white text-2xl`}></i>
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-slate-900 mb-1">
                      {isEditMode ? 'Edit Employee' : 'Employee Registration'}
                    </h1>
                    <p className="text-slate-600">
                      {isEditMode
                        ? `Updating details for ${editEmployee?.name || 'employee'}`
                        : 'Register new employees with comprehensive profile and role management'
                      }
                    </p>
                  </div>
                  {sidebarState.isCollapsed && (
                    <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-amber-100 text-amber-800 border border-amber-200">
                      <i className="bi bi-layout-sidebar-inset mr-2"></i>
                      Compact View
                    </span>
                  )}
                </div>

                {/* Enhanced Breadcrumb */}
                <nav className="flex" aria-label="Breadcrumb">
                  <ol className="inline-flex items-center space-x-2">
                    <li className="inline-flex items-center">
                      <a href="/" className="inline-flex items-center text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors duration-200 px-2 py-1 rounded-md hover:bg-blue-50">
                        <i className="bi bi-house-door mr-2"></i>
                        Admin
                      </a>
                    </li>
                    <li>
                      <div className="flex items-center">
                        <i className="bi bi-chevron-right text-slate-400 mx-1"></i>
                        <span className="text-sm font-medium text-slate-500 px-2 py-1">Employee Management</span>
                      </div>
                    </li>
                    <li aria-current="page">
                      <div className="flex items-center">
                        <i className="bi bi-chevron-right text-slate-400 mx-1"></i>
                        <span className="text-sm font-medium text-slate-900 px-2 py-1 bg-slate-100 rounded-md">
                          {isEditMode ? 'Edit Employee' : 'Register Employee'}
                        </span>
                      </div>
                    </li>
                  </ol>
                </nav>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-teal-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <i className="bi bi-person-plus text-emerald-600 text-lg"></i>
                </div>
                <h2 className="text-xl font-semibold text-slate-900">Employee Registration Form</h2>
              </div>
            </div>

            <div className="p-8">
              {/* Success/Error Messages */}
              {successMessage && (
                <div className="bg-emerald-50 border-l-4 border-emerald-400 p-6 rounded-xl shadow-sm mb-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <i className="bi bi-check-circle-fill text-emerald-600 text-xl"></i>
                      </div>
                    </div>
                    <div className="ml-3 flex-1">
                      <h3 className="text-emerald-800 font-semibold">Success!</h3>
                      <p className="text-emerald-700 mt-1">{successMessage}</p>
                    </div>
                    <div className="ml-auto pl-3">
                      <button
                        className="inline-flex p-2 text-emerald-400 hover:text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors duration-200"
                        onClick={() => setSuccessMessage("")}
                      >
                        <i className="bi bi-x-lg"></i>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="bg-red-50 border-l-4 border-red-400 p-6 rounded-xl shadow-sm mb-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <i className="bi bi-exclamation-triangle-fill text-red-400 text-xl"></i>
                    </div>
                    <div className="ml-3 flex-1">
                      <h3 className="text-red-800 font-semibold">Error</h3>
                      <p className="text-red-700 mt-1">{errorMessage}</p>
                    </div>
                    <div className="ml-auto pl-3">
                      <button
                        className="inline-flex p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors duration-200"
                        onClick={() => setErrorMessage("")}
                      >
                        <i className="bi bi-x-lg"></i>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={submit} className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Personal Information Section */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <i className="bi bi-person text-blue-600 text-lg"></i>
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900">Personal Information</h3>
                    </div>

                    {/* First Name */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${formErrors.fname
                            ? 'border-red-300 bg-red-50'
                            : 'border-slate-300 hover:border-slate-400'
                          }`}
                        name="fname"
                        value={data.fname}
                        onChange={handleChange}
                        placeholder="Enter first name"
                      />
                      {formErrors.fname && (
                        <p className="mt-2 text-sm text-red-600">{formErrors.fname}</p>
                      )}
                    </div>

                    {/* Last Name */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Last Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${formErrors.lname
                            ? 'border-red-300 bg-red-50'
                            : 'border-slate-300 hover:border-slate-400'
                          }`}
                        name="lname"
                        value={data.lname}
                        onChange={handleChange}
                        placeholder="Enter last name"
                      />
                      {formErrors.lname && (
                        <p className="mt-2 text-sm text-red-600">{formErrors.lname}</p>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <i className="bi bi-envelope text-slate-400"></i>
                        </div>
                        <input
                          type="email"
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${formErrors.email
                              ? 'border-red-300 bg-red-50'
                              : 'border-slate-300 hover:border-slate-400'
                            }`}
                          name="email"
                          value={data.email}
                          onChange={handleChange}
                          placeholder="Enter email address"
                        />
                      </div>
                      {formErrors.email && (
                        <p className="mt-2 text-sm text-red-600">{formErrors.email}</p>
                      )}
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <i className="bi bi-telephone text-slate-400"></i>
                        </div>
                        <input
                          type="tel"
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${formErrors.phone
                              ? 'border-red-300 bg-red-50'
                              : 'border-slate-300 hover:border-slate-400'
                            }`}
                          name="phone"
                          value={data.phone}
                          onChange={handleChange}
                          placeholder="Enter phone number"
                        />
                      </div>
                      {formErrors.phone && (
                        <p className="mt-2 text-sm text-red-600">{formErrors.phone}</p>
                      )}
                    </div>

                    {/* Gender */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Gender <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="sex"
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${formErrors.sex
                            ? 'border-red-300 bg-red-50'
                            : 'border-slate-300 hover:border-slate-400'
                          }`}
                        value={data.sex}
                        onChange={handleChange}
                      >
                        <option value="">Select gender</option>
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                      </select>
                      {formErrors.sex && (
                        <p className="mt-2 text-sm text-red-600">{formErrors.sex}</p>
                      )}
                    </div>
                  </div>

                  {/* Work Information Section */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <i className="bi bi-briefcase text-purple-600 text-lg"></i>
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900">Work Information</h3>
                    </div>

                    {/* Full Name (Auto-generated) */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Full Name (Auto-generated)
                      </label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 text-slate-600"
                        name="name"
                        value={data.name}
                        readOnly
                        placeholder="Will be generated from first and last name"
                      />
                      <p className="mt-1 text-xs text-slate-500">
                        This field is automatically generated from first and last name
                      </p>
                    </div>

                    {/* Role */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Role <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="role_id"
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${formErrors.role_id
                            ? 'border-red-300 bg-red-50'
                            : 'border-slate-300 hover:border-slate-400'
                          }`}
                        value={data.role_id}
                        onChange={handleChange}
                      >
                        <option value="">Select a role</option>
                        {roles.map((role) => (
                          <option key={role.role_id} value={role.role_id}>
                            {role.role_name}
                          </option>
                        ))}
                      </select>
                      {formErrors.role_id && (
                        <p className="mt-2 text-sm text-red-600">{formErrors.role_id}</p>
                      )}
                    </div>

                    {/* Department */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Department (Optional)
                      </label>
                      <select
                        name="department_id"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-400 transition-colors duration-200"
                        value={data.department_id}
                        onChange={handleChange}
                      >
                        <option value="">Select a department</option>
                        {departments.map((department) => (
                          <option key={department.department_id} value={department.department_id}>
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Supervisor */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Supervisor (Optional)
                      </label>
                      <select
                        name="supervisor_id"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-400 transition-colors duration-200"
                        value={data.supervisor_id}
                        onChange={handleChange}
                      >
                        <option value="">Select a supervisor</option>
                        {supervisors.map((supervisor) => (
                          <option key={supervisor.employee_id} value={supervisor.employee_id}>
                            {supervisor.fname} {supervisor.lname}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-200">
                  <button
                    type="button"
                    className="px-6 py-3 text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 hover:border-slate-400 transition-all duration-200 font-medium"
                    onClick={() => navigate('/EmployeeTable')}
                  >
                    <i className="bi bi-arrow-left mr-2"></i>
                    Back to List
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 bg-gradient-to-r from-[#075985] to-[#0c4a6e] hover:from-[#0369a1] hover:to-[#075985] text-white font-semibold rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:transform-none"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2 inline-block"></div>
                        {isEditMode ? 'Saving...' : 'Registering...'}
                      </>
                    ) : (
                      <>
                        <i className={`bi ${isEditMode ? 'bi-check-lg' : 'bi-person-plus'} mr-2`}></i>
                        {isEditMode ? 'Save Changes' : 'Register Employee'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeRegistration;
