/**
 * Public Portal Configuration & UI Placeholders
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

export const PORTAL_CONFIG = {
  orgName: "Ethiopian IT Park Corporation",
  orgSubTitle: "Visitor & Material Management System (VMMS)",
  fdreNotice: "Federal Democratic Republic of Ethiopia",
  portalVersion: "PUBLIC PORTAL V3.4 • SECURE SSL",
  gatewayId: "EITPC-PUB-01",
  gateCode: "ETH-ICT-01",
  nodeInfo: "Node: ET-ADD-DC01 • Host: EITPC-SEC-SRV",
  supportDesk: {
    phone: "+251 11 888 7700",
    email: "info@eitpc.gov.et",
    supportEmail: "support@eitpc.gov.et"
  },
  categories: [
    { id: 'individual_visitor', label: 'Individual Visitor', icon: 'User' },
    { id: 'corporate_liaison', label: 'Corporate Liaison', icon: 'Building2' },
    { id: 'tech_contractor', label: 'Tech Contractor', icon: 'Users' },
    { id: 'diplomatic_gov', label: 'Diplomatic / Gov', icon: 'Landmark' }
  ],
  stats: [
    { label: "TECH TENANTS", value: "35+" },
    { label: "PASS APPROVAL", value: "< 3 min" },
    { label: "ENCRYPTED", value: "100%" }
  ]
};
