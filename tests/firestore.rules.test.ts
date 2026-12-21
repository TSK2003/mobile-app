import fs from 'fs';
import path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'connectchat-rules-test',
    firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, '../firebase/firestore.rules'), 'utf8'),
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'chats', 'alice__bob'), {
      participants: ['alice', 'bob'],
      createdAt: 1000,
      lastMessage: 'Hello',
      lastMessageAt: 1000,
      lastMessageSenderId: 'alice',
    });
    await setDoc(doc(db, 'chats/alice__bob/messages/m1'), {
      senderId: 'alice',
      text: 'Hello Bob',
      messageType: 'text',
      createdAt: 1000,
      clientCreatedAt: 1000,
      status: 'sent',
    });
    await setDoc(doc(db, 'chats/alice__bob/memberData/alice'), {
      unreadCount: 0,
      notificationEnabled: true,
    });
  });
});

describe('ConnectChat Firestore security rules', () => {
  test('denies unauthenticated access to chats and messages', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'chats', 'alice__bob')));
    await assertFails(getDoc(doc(anonDb, 'chats/alice__bob/messages/m1')));
  });

  test('denies listing the full users directory', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(getDocs(collection(aliceDb, 'users')));
  });

  test('allows participant to read chat and messages, blocks outsider', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    const charlieDb = testEnv.authenticatedContext('charlie').firestore();

    await assertSucceeds(getDoc(doc(aliceDb, 'chats', 'alice__bob')));
    await assertSucceeds(getDoc(doc(aliceDb, 'chats/alice__bob/messages/m1')));

    await assertFails(getDoc(doc(charlieDb, 'chats', 'alice__bob')));
    await assertFails(getDoc(doc(charlieDb, 'chats/alice__bob/messages/m1')));
  });

  test('allows sender to create message only with their own senderId and status sent', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(
      setDoc(doc(aliceDb, 'chats/alice__bob/messages/m2'), {
        senderId: 'alice',
        text: 'Valid message',
        messageType: 'text',
        createdAt: 2000,
        clientCreatedAt: 2000,
        status: 'sent',
      })
    );

    // Spoofing senderId must fail
    await assertFails(
      setDoc(doc(aliceDb, 'chats/alice__bob/messages/m3'), {
        senderId: 'bob',
        text: 'Spoofed',
        messageType: 'text',
        createdAt: 2000,
        clientCreatedAt: 2000,
        status: 'sent',
      })
    );

    // Client attempting to mark message 'read' directly must fail
    await assertFails(
      setDoc(doc(aliceDb, 'chats/alice__bob/messages/m4'), {
        senderId: 'alice',
        text: 'Fake read',
        messageType: 'text',
        createdAt: 2000,
        clientCreatedAt: 2000,
        status: 'read',
      })
    );
  });

  test('member cannot directly tamper with unreadCount', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(
      updateDoc(doc(aliceDb, 'chats/alice__bob/memberData/alice'), {
        notificationEnabled: false,
      })
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'chats/alice__bob/memberData/alice'), {
        unreadCount: 0,
      })
    );
  });
});
