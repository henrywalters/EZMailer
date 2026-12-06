export enum Privilege {
    View = 'VIEW',
    Send = 'SEND',
    Manage = 'MANAGE',
}

export const API_KEY_PRIVILEGES = [Privilege.View, Privilege.Send];
