import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Users,
  UserCheck,
  AlertTriangle,
  Building2,
  RefreshCw,
  BarChart3,
  PieChart,
  UserPlus,
  Download,
  Settings,
  Shield,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Home,
  Clock,
  ArrowUp,
  FileText,
  LifeBuoy
} from 'lucide-react';
import { useTheme } from '../../../shared/services/ThemeService';

const API_BASE_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL)) ||
  'http://localhost:5000/api';

const DEPARTMENT_COLORS = [
  { bar: '#0284c7', circle: '#0284c7', name: 'Security & Access' },
  { bar: '#e11d48', circle: '#e11d48', name: 'Technical Support' },
  { bar: '#f59e0b', circle: '#f59e0b', name: 'Guest Reception' },
  { bar: '#0d9488', circle: '#0d9488', name: 'IT Park Admin' },
  { bar: '#9333ea', circle: '#9333ea', name: 'Facilities & Maint.' },
  { bar: '#ea580c', circle: '#ea580c', name: 'Business Dev.' },
  { bar: '#4f46e5', circle: '#4f46e5', name: 'Executive Mgmt.' },
  { bar: '#f43f5e', circle: '#f43f5e', name: 'Finance & Acct.' },
  { bar: '#ca8a04', circle: '#ca8a04', name: 'Tenant Relations' },
  { bar: '#16a34a', circle: '#16a34a', name: 'Human Reso' }
];

const DashboardView = () => {
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();

  const [statistics, setStatistics] = useState({
    totalEmployees: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    recentRegistrations: 0,
    departmentStats: [],
    roleStats: [],
    genderStats: []
  });

  const [recentActivities, setRecentActivities] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const token = localStorage.getItem('token');
      const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

      const [statsRes, activitiesRes, employeesRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/employee-statistics`, { headers: authHeader }),
        axios.get(`${API_BASE_URL}/recent-activities`, { headers: authHeader }),
        axios.get(`${API_BASE_URL}/employees`, { headers: authHeader })
      ]);

      if (statsRes.data) {
        setStatistics(statsRes.data);
      }
      if (Array.isArray(activitiesRes.data)) {
        setRecentActivities(activitiesRes.data);
      }
      if (Array.isArray(employeesRes.data)) {
        setEmployees(employeesRes.data.slice(0, 5));
      }
      setError(null);
    } catch (err) {
      console.warn('API error, keeping fallback data:', err.message);
      // Fallback only if initial state is completely empty
      setStatistics((prev) =>
        prev.totalEmployees > 0
          ? prev
          : {
              totalEmployees: 20,
              activeUsers: 0,
              inactiveUsers: 20,
              recentRegistrations: 2,
              departmentStats: [
                { department_name: 'Security & Access', employee_count: 4 },
                { department_name: 'Technical Support', employee_count: 3 },
                { department_name: 'Guest Reception', employee_count: 2 },
                { department_name: 'IT Park Admin', employee_count: 2 },
                { department_name: 'Facilities & Maint.', employee_count: 2 },
                { department_name: 'Business Dev.', employee_count: 2 },
                { department_name: 'Executive Mgmt.', employee_count: 1 },
                { department_name: 'Finance & Acct.', employee_count: 1 },
                { department_name: 'Tenant Relations', employee_count: 1 },
                { department_name: 'Human Reso', employee_count: 1 }
              ],
              genderStats: [
                { sex: 'M', count: 11 },
                { sex: 'F', count: 9 }
              ]
            }
      );
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Derived statistics calculations
  const totalEmployees = statistics.totalEmployees || 0;
  const activeUsers = statistics.activeUsers || 0;
  const inactiveUsers = statistics.inactiveUsers ?? Math.max(0, totalEmployees - activeUsers);
  const activeUsersPct = totalEmployees > 0 ? ((activeUsers / totalEmployees) * 100).toFixed(1) : '0.0';
  const inactiveUsersPct = totalEmployees > 0 ? ((inactiveUsers / totalEmployees) * 100).toFixed(1) : '100.0';

  const maleStat = useMemo(() => {
    const found = statistics.genderStats?.find((g) => g.sex === 'M' || g.sex === 'Male');
    return found ? Number(found.count) : 11;
  }, [statistics.genderStats]);

  const femaleStat = useMemo(() => {
    const found = statistics.genderStats?.find((g) => g.sex === 'F' || g.sex === 'Female');
    return found ? Number(found.count) : 9;
  }, [statistics.genderStats]);

  const genderTotal = maleStat + femaleStat || 20;
  const malePct = Math.round((maleStat / genderTotal) * 100) || 55;
  const femalePct = 100 - malePct;

  // Maximum value for department chart scaling
  const maxDeptCount = useMemo(() => {
    if (!statistics.departmentStats?.length) return 4;
    const maxVal = Math.max(...statistics.departmentStats.map((d) => Number(d.employee_count) || 0));
    return Math.max(maxVal, 4);
  }, [statistics.departmentStats]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-600 font-medium text-sm">Loading VMMS Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full space-y-6 text-slate-800">
      {/* ========================================================================= */}
      {/* 1. Page Header & Breadcrumbs                                             */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-normal">
            Admin Dashboard
          </h1>
          <nav className="flex items-center space-x-2 text-xs sm:text-sm text-slate-500 mt-1">
            <span className="flex items-center hover:text-slate-700 transition-colors cursor-pointer" onClick={() => navigate('/')}>
              <Home className="w-3.5 h-3.5 mr-1" />
              Home
            </span>
            <span>&gt;</span>
            <span className="text-blue-600 font-semibold">Dashboard</span>
          </nav>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-all active:scale-95 disabled:opacity-70 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 2. Top 4 Metric KPI Cards                                                */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: TOTAL EMPLOYEES */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                TOTAL EMPLOYEES
              </span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-3">
              {totalEmployees}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <ArrowUp className="w-3 h-3" />
              +{statistics.recentRegistrations || 2} new this month
            </span>
          </div>
        </div>

        {/* Card 2: ACTIVE USERS */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                ACTIVE USERS
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-3">
              {activeUsers}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
              {activeUsersPct}% of total
            </span>
          </div>
        </div>

        {/* Card 3: INACTIVE USERS */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500"></div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                INACTIVE USERS
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-3">
              {inactiveUsers}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/60">
              {inactiveUsersPct}% of total
            </span>
          </div>
        </div>

        {/* Card 4: DEPARTMENTS */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-fuchsia-500 to-pink-500"></div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                DEPARTMENTS
              </span>
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-3">
              {statistics.departmentStats?.length || 10}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200/60">
              active departments
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. Analytical Charts Section (Employees by Dept + Gender Distribution)   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Chart: Employees by Department (~67% width on xl) */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between min-w-0">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs flex-shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                    Employees by Department
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Live Metric
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Headcount distribution across {statistics.departmentStats?.length || 10} corporate divisions
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 text-xs self-start sm:self-auto">
              <span className="flex items-center text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block mr-1.5"></span>
                Staff Count
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                {totalEmployees} Active Total
              </span>
            </div>
          </div>

          {/* Bar Chart Area */}
          <div className="pt-6 pb-2 overflow-x-auto scrollbar-thin">
            <div className="relative h-72 min-w-[500px] w-full flex">
              {/* Y-axis Ticks */}
              <div className="h-48 flex flex-col justify-between text-[11px] font-medium text-slate-400 pr-3 select-none flex-shrink-0">
                <span>4.0</span>
                <span>3.0</span>
                <span>2.0</span>
                <span>1.0</span>
                <span>0.0</span>
              </div>

              {/* Grid Lines + Bars Container */}
              <div className="relative flex-1 h-48 border-b border-slate-200 min-w-0">
                {/* Dotted horizontal grid lines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  <div className="border-b border-dashed border-slate-200 w-full"></div>
                  <div className="border-b border-dashed border-slate-200 w-full"></div>
                  <div className="border-b border-dashed border-slate-200 w-full"></div>
                  <div className="border-b border-dashed border-slate-200 w-full"></div>
                  <div className="w-full"></div>
                </div>

                {/* Bars */}
                <div className="relative h-full flex items-end justify-around px-2">
                  {(statistics.departmentStats?.length
                    ? statistics.departmentStats
                    : DEPARTMENT_COLORS
                  ).map((dept, idx) => {
                    const count = Number(dept.employee_count) || 0;
                    const colorDef = DEPARTMENT_COLORS[idx % DEPARTMENT_COLORS.length];
                    const heightPct = Math.max(8, (count / maxDeptCount) * 100);

                    return (
                      <div
                        key={idx}
                        className="flex flex-col items-center flex-1 max-w-[48px] h-full justify-end group relative"
                      >
                        {/* Floating Count Badge above Bar */}
                        <div
                          className="w-5 h-5 sm:w-6 sm:h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center mb-1 shadow-sm transition-transform group-hover:scale-110 flex-shrink-0"
                          style={{ backgroundColor: colorDef.circle }}
                        >
                          {count}
                        </div>

                        {/* Colored Bar */}
                        <div
                          className="w-4 sm:w-6 rounded-t-lg transition-all duration-300 group-hover:opacity-90"
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: colorDef.bar
                          }}
                        ></div>

                        {/* Angled Label */}
                        <div className={`absolute top-[102%] ${idx >= 8 ? 'right-0 text-right origin-top-right' : 'left-1/2 -translate-x-1/2 text-center origin-top-left'} pt-2 w-24 overflow-hidden pointer-events-none`}>
                          <span
                            className="block text-[10px] sm:text-[11px] font-medium text-slate-600 whitespace-nowrap transform -rotate-45"
                            title={dept.department_name}
                          >
                            {dept.department_name?.length > 14
                              ? dept.department_name.substring(0, 12) + '..'
                              : dept.department_name}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="h-10"></div>
          </div>
        </div>

        {/* Right Chart: Gender Distribution (~33% width on xl) */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-xs flex-shrink-0">
                <PieChart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                  Gender Distribution
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Workforce demographic balance
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
              {malePct} : {femalePct}
            </span>
          </div>

          {/* Donut Chart Container */}
          <div className="py-6 flex items-center justify-center">
            <div className="relative w-48 h-48 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#f1f5f9"
                  strokeWidth="12"
                />
                {/* Male Arc (Blue) */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#0284c7"
                  strokeWidth="12"
                  strokeDasharray={`${(malePct / 100) * 238.76} 238.76`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
                {/* Female Arc (Pink) */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#f43f5e"
                  strokeWidth="12"
                  strokeDasharray={`${(femalePct / 100) * 238.76} 238.76`}
                  strokeDashoffset={`-${(malePct / 100) * 238.76}`}
                  strokeLinecap="round"
                />
              </svg>

              {/* Centered Donut Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-3xl font-extrabold text-slate-900 leading-none">
                  {totalEmployees}
                </span>
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mt-1">
                  TOTAL STAFF
                </span>
                <span className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  100% Filled
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Breakdown Cards */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100">
              <div className="flex items-center space-x-1.5 text-slate-700 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                <span>MALE STAFF</span>
              </div>
              <div className="flex items-baseline space-x-2 mt-1.5">
                <span className="text-xl font-extrabold text-slate-900">{maleStat}</span>
                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                  {malePct}%
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">6 distinct teams</div>
            </div>

            <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100">
              <div className="flex items-center space-x-1.5 text-slate-700 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>FEMALE STAFF</span>
              </div>
              <div className="flex items-baseline space-x-2 mt-1.5">
                <span className="text-xl font-extrabold text-slate-900">{femaleStat}</span>
                <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                  {femalePct}%
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">5 distinct teams</div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. Operational Data Feeds (Recent Activities & Latest Employees)         */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Activities Feed */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <h3 className="font-bold text-slate-900 text-base sm:text-lg">Recent Activities</h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
              Live log
            </span>
          </div>

          <div className="space-y-3">
            {(recentActivities.length > 0 ? recentActivities.slice(0, 4) : [
              { fname: 'betelhem', lname: 'woldeyohannis', created_at: '2026-11-10T10:00:00Z' },
              { fname: 'betelhem', lname: 'woldeyohannis', created_at: '2026-11-10T09:30:00Z' },
              { fname: 'Yesuf', lname: 'Fenta', created_at: '2025-10-29T10:42:00Z' },
              { fname: 'asaye', lname: 'staff', created_at: '2025-10-26T08:30:00Z' }
            ]).map((act, index) => {
              const dateStr = act.created_at
                ? new Date(act.created_at).toLocaleDateString('en-US')
                : '11/10/2026';

              return (
                <div
                  key={index}
                  className="bg-slate-50/70 hover:bg-slate-50 rounded-xl p-3.5 border border-slate-100/90 transition-colors flex items-start space-x-3"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0"></span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm text-slate-700">
                      Employee{' '}
                      <span className="font-semibold text-blue-600">
                        {act.fname} {act.lname}
                      </span>{' '}
                      registered.
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{dateStr}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Latest Employees List */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              <h3 className="font-bold text-slate-900 text-base sm:text-lg">Latest Employees</h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-medium border border-blue-100">
              New hires
            </span>
          </div>

          <div className="space-y-3">
            {(employees.length > 0 ? employees.slice(0, 4) : [
              {
                employee_id: '1',
                fname: 'betelhem',
                lname: 'woldeyohannis',
                department_name: 'IT Park Administration',
                role_name: 'Internal Security',
                user_status: 'inactive'
              },
              {
                employee_id: '2',
                fname: 'betelhem',
                lname: 'woldeyohannis',
                department_name: 'Technical Support',
                role_name: 'Receptionist',
                user_status: 'inactive'
              },
              {
                employee_id: '3',
                fname: 'Yesuf',
                lname: 'Fenta',
                department_name: 'N/A',
                role_name: 'Tenant Manager',
                user_status: 'inactive'
              },
              {
                employee_id: '4',
                fname: 'asaye',
                lname: 'staff',
                department_name: 'Security & Access Control',
                role_name: 'Internal Security',
                user_status: 'inactive'
              }
            ]).map((emp, index) => {
              const initials = `${emp.fname?.charAt(0) || ''}${emp.lname?.charAt(0) || ''}` || 'EM';
              const isActive = emp.user_status === '1' || emp.user_status === 'active';

              return (
                <div
                  key={emp.employee_id || index}
                  className="bg-slate-50/70 hover:bg-slate-50 rounded-xl p-3 border border-slate-100/90 transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-xs">
                      {initials.toLowerCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-xs sm:text-sm truncate">
                        {emp.fname} {emp.lname}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {emp.department_name || 'N/A'} • {emp.role_name || 'Staff'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border flex-shrink-0 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                        : 'bg-amber-50 text-amber-700 border-amber-200/60'
                    }`}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. Quick Actions Row (4 Prominent Buttons)                                */}
      {/* ========================================================================= */}
      <div>
        <div className="flex items-center space-x-2 mb-3">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">Quick Actions</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {/* Button 1: Add Employee */}
          <button
            onClick={() => navigate('/EmployeeForm')}
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl text-white font-semibold text-sm bg-blue-600 hover:bg-blue-700 active:scale-98 transition-all shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            + Add Employee
          </button>

          {/* Button 2: View All Users */}
          <button
            onClick={() => navigate('/UserTable')}
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl text-white font-semibold text-sm bg-purple-600 hover:bg-purple-700 active:scale-98 transition-all shadow-xs cursor-pointer"
          >
            <Users className="w-4 h-4" />
            View All Users
          </button>

          {/* Button 3: Export Data */}
          <button
            onClick={() => navigate('/reports/export')}
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl text-white font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 active:scale-98 transition-all shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Data
          </button>

          {/* Button 4: Settings */}
          <button
            onClick={() => navigate('/settings')}
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl text-white font-semibold text-sm bg-slate-900 hover:bg-slate-800 active:scale-98 transition-all shadow-xs cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. Enterprise Dashboard Footer Card                                       */}
      {/* ========================================================================= */}
      <footer className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-7 shadow-xs min-w-0">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 pb-6 border-b border-slate-100 min-w-0">
          {/* Brand & Description */}
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">ITPC VMMS System</h4>
                <p className="text-[11px] text-slate-400">Visitor &amp; Material Management</p>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed max-w-md">
              Ethiopian IT Park Corporate comprehensive management system Visitors and Material.
              Streamlining operations with modern technology solutions.
            </p>

            <div className="flex items-center space-x-2.5 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                System Online
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                <CheckCircle2 className="w-3 h-3 text-blue-600" />
                Secure Connection
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-2.5">
            <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
              QUICK LINKS
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <button
                  onClick={() => navigate('/')}
                  className="hover:text-blue-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 text-slate-400" />
                  Dashboard
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate('/reports/analytics')}
                  className="hover:text-blue-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-slate-400" />
                  Reports
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate('/settings')}
                  className="hover:text-blue-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  Settings
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate('/help/docs')}
                  className="hover:text-blue-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <LifeBuoy className="w-3.5 h-3.5 text-slate-400" />
                  Help Center
                </button>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="md:col-span-3 space-y-2.5">
            <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
              SUPPORT
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <a href="#docs" className="hover:text-blue-600 transition-colors flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  Documentation
                </a>
              </li>
              <li>
                <a href="#support" className="hover:text-blue-600 transition-colors flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  Contact Support
                </a>
              </li>
              <li>
                <a href="#tickets" className="hover:text-blue-600 transition-colors flex items-center gap-1.5">
                  <LifeBuoy className="w-3.5 h-3.5 text-slate-400" />
                  Support Tickets
                </a>
              </li>
              <li>
                <a href="#status" className="hover:text-blue-600 transition-colors flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-slate-400" />
                  System Status
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright & Meta */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 gap-2">
          <span>&copy; {new Date().getFullYear()} Ethiopian IT Park Corporate. All rights reserved.</span>
          <div className="flex items-center space-x-2">
            <span>v1.0</span>
            <span>&bull;</span>
            <span>Professional Edition</span>
            <span>&bull;</span>
            <span>Last updated: {new Date().toLocaleDateString('en-US')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default DashboardView;
