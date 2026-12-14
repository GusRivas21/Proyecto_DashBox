export interface PermissionFlags {
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canCancel?: boolean;
    canActivate?: boolean;
    canDeactivate?: boolean;
    canEdit?: boolean;
    canView?: boolean;
}