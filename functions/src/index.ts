import * as admin from 'firebase-admin';

admin.initializeApp();

export { onMessageCreated } from './notifications/onMessageCreated';
export { createPrivateChat } from './chats/createPrivateChat';
export { markMessagesDelivered, markMessagesRead } from './chats/receipts';
export { lookupUsers } from './users/lookupUsers';
export { deleteUserAccount } from './users/deleteUserAccount';
