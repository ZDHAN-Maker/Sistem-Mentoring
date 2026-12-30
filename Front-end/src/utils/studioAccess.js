/** Pemilik paket Studio, atau pemilik yang turun paket tetapi masih punya sisa tim untuk dibereskan. */
export const canManageTeam = (workspace) =>
  Boolean(workspace?.is_owner) &&
  (Boolean(workspace.limits?.features?.admin_panel) || (workspace.members?.length || 0) > 1);
