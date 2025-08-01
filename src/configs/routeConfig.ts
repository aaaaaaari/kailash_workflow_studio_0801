export const ROUTES = {
  // home page
  HOME: "/",

  // auth routes
  LOGIN: "/login",
  REGISTER: "/register",

  // user routes
  ACCOUNT: "/account/:userId",
  ACCOUNT_BY_ID: (userId: string) => `/account/${userId}`,

  // workflow routes
  WORKFLOWS: "/workflows",
  WORKFLOW_DETAIL: "/workflows/:workflowId",
  WORKFLOW_DETAIL_BY_ID: (workflowId: string | number) =>
    `/workflows/${workflowId}`,

  // gateway routes
  GATEWAYS: "/gateways",
  GATEWAY_DETAIL: "/gateways/:gatewayId",
  GATEWAY_DETAIL_BY_ID: (gatewayId: string) => `/gateways/${gatewayId}`,
} as const;

export default ROUTES;
